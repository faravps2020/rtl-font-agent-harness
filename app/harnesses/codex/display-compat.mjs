import { open, stat } from 'node:fs/promises';
import path from 'node:path';
import { readArchive, sha256 } from '../../server/asar.mjs';

// Inspect the installed renderer as data only. Require markup emitted by
// JavaScript, since an unused CSS selector can outlive the corresponding UI.
const markers = {
  origin: /["'\x60]app:\/\/-[/?"'\x60]/,
  thread: /["']data-thread-find-target["']\s*:\s*["']conversation["']/,
  composer: /["']data-codex-composer-root["']\s*:/,
  assistant: /["']data-markdown-text-style["']\s*:/,
  prose: /["']assistant-message["']/,
  user: /["']data-(?:user-message-bubble|orbit-message-text-part)["']\s*:/,
  width: /(?:max-w-\(--thread-(?:body|content)-max-width\)|max-w-\[var\(--thread-content-max-width(?:,48rem)?\)\]|inline-\[min\(100cqi,var\(--thread-body-max-width\)\)\])/,
};

const MiB = 1024 * 1024;
async function readAt(file, start, size) {
  const buffer = Buffer.allocUnsafe(size);
  for (let offset = 0; offset < size;) {
    const { bytesRead } = await file.read(buffer, offset, size - offset, start + offset);
    if (!bytesRead) throw new Error('Truncated Codex archive.');
    offset += bytesRead;
  }
  return buffer;
}

// webview.asar can exceed 400 MB. Read its index and batch nearby JS
// entries, without loading the complete archive or executing any of it.
async function inspectArchive(filename, size, visit) {
  const file = await open(filename, 'r');
  try {
    const prefix = await readAt(file, 0, 8);
    const start = 8 + prefix.readUInt32LE(4);
    if (start > size || start > 16 * MiB) throw new Error('Invalid Codex index size.');
    const index = readArchive(await readAt(file, 0, start));
    let window = Buffer.alloc(0);
    let base = 0;
    return await visit(index, async entry => {
      const offset = start + Number(entry.offset);
      const length = entry.size;
      if (entry.unpacked || !Number.isSafeInteger(offset) || offset < start ||
          !Number.isSafeInteger(length) || length < 0 || length > 32 * MiB || offset + length > size) {
        throw new Error('Invalid Codex archive entry.');
      }
      if (offset < base || offset + length > base + window.length) {
        base = offset;
        window = await readAt(file, base, Math.min(size - base, Math.max(length, 4 * MiB)));
      }
      const bytes = window.subarray(offset - base, offset - base + length);
      if (entry.integrity?.algorithm !== 'SHA256' || sha256(bytes) !== entry.integrity.hash) {
        throw new Error('Invalid Codex entry checksum.');
      }
      return bytes;
    });
  } finally {
    await file.close();
  }
}

function scripts(folder, entries = []) {
  for (const [name, entry] of Object.entries(folder.files)) {
    if (entry.files) scripts(entry, entries);
    else if (/\.m?js$/i.test(name) && entry.size) entries.push(entry);
  }
  return entries;
}

async function inspect(app, webview, sizes) {
  const pkg = await inspectArchive(app, sizes[0], async (index, read) =>
    JSON.parse((await read(index.entry('package.json'))).toString('utf8')));
  if (pkg.name !== 'openai-codex-electron' || !/^\d+\.\d+\.\d+$/.test(pkg.version)) {
    return { displaySupported: false, displayReason: 'package' };
  }
  const missing = new Set(Object.keys(markers));
  await inspectArchive(webview, sizes[1], async (index, read) => {
    const assets = index.entry('webview/assets');
    if (!assets?.files) return;
    for (const script of scripts(assets).sort((a, b) => a.offset - b.offset)) {
      const source = (await read(script)).toString('latin1');
      for (const key of missing) if (markers[key].test(source)) missing.delete(key);
      if (!missing.size) break;
    }
  });
  return { electronAppVersion: pkg.version, displaySupported: !missing.size,
    displayReason: missing.size ? 'renderer' : null, displayMissing: [...missing] };
}

// Status, discovery and the launcher share a single pending check per build.
// Include both file identities so an in-place replacement invalidates it.
const checks = new Map();
export async function displayCompatibility(archiveFile) {
  const webview = path.join(path.dirname(archiveFile), 'webview.asar');
  try {
    const files = await Promise.all([stat(archiveFile), stat(webview)]);
    const key = files.map(f => [f.dev, f.ino, f.size, f.mtimeMs, f.ctimeMs].join(':')).join('|');
    const previous = checks.get(archiveFile);
    if (previous?.key === key) return await previous.result;
    const result = inspect(archiveFile, webview, files.map(f => f.size));
    if (checks.size >= 8) checks.delete(checks.keys().next().value);
    checks.set(archiveFile, { key, result });
    return await result;
  } catch {
    checks.delete(archiveFile);
    return { displaySupported: false, displayReason: 'archive' };
  }
}
