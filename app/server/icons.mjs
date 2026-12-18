import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { writeAtomic } from './state.mjs';

const exec = promisify(execFile);
const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const maxIconBytes = 128 * 1024;
const cacheDir = process.env.RTL_ES_ICON_CACHE_DIR || fileURLToPath(new URL('../icon-cache/', import.meta.url));
const cached = new Map();
const pending = new Map();
const queue = [];
let active = 0;

const extractIcon = String.raw`
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$icon = [System.Drawing.Icon]::ExtractAssociatedIcon($env:RTL_ES_ICON_EXE)
if (!$icon) { return }
try {
  $bitmap = $icon.ToBitmap()
  try {
    $stream = [System.IO.MemoryStream]::new()
    try {
      $bitmap.Save($stream, [System.Drawing.Imaging.ImageFormat]::Png)
      [Console]::Write([Convert]::ToBase64String($stream.ToArray()))
    } finally { $stream.Dispose() }
  } finally { $bitmap.Dispose() }
} finally { $icon.Dispose() }
`;

function validPng(bytes) {
  return bytes && bytes.length >= 24 && bytes.length <= maxIconBytes &&
    bytes.subarray(0, 8).equals(pngSignature) && bytes.toString('ascii', 12, 16) === 'IHDR' &&
    [bytes.readUInt32BE(16), bytes.readUInt32BE(20)].every(size => size > 0 && size <= 512);
}

function within(root, file) {
  const relative = path.relative(root, file);
  return relative && relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
}

async function packageIcon(installation, packageId) {
  const root = await realpath(path.dirname(installation.installDir));
  const manifest = await readFile(path.join(root, 'AppxManifest.xml'), 'utf8');
  const app = [...manifest.matchAll(/<Application\b[^>]*>[\s\S]*?<\/Application>/gi)]
    .find(([entry]) => /\bId="([^"]+)"/i.exec(entry)?.[1] === packageId);
  const logo = app && /\bSquare44x44Logo="([^"]+\.png)"/i.exec(app[0])?.[1];
  if (!logo) return null;
  const file = path.resolve(root, logo);
  if (!within(root, file)) return null;
  const stem = file.slice(0, -4);
  for (const candidate of [stem + '.targetsize-64_altform-lightunplated.png',
    stem + '.targetsize-48_altform-lightunplated.png', stem + '.targetsize-256_altform-lightunplated.png',
    stem + '.scale-200.png', file]) {
    const resolved = await realpath(candidate).catch(() => null);
    if (!resolved || !within(root, resolved)) continue;
    const size = await stat(resolved);
    if (!size.isFile() || size.size > maxIconBytes) continue;
    const bytes = await readFile(resolved);
    if (validPng(bytes)) return bytes;
  }
  return null;
}

async function executableIcon(file) {
  const { stdout } = await exec(powershell, ['-NoProfile', '-NonInteractive', '-Command', extractIcon], {
    windowsHide: true, timeout: 8000, maxBuffer: maxIconBytes * 2,
    env: { ...process.env, RTL_ES_ICON_EXE: file },
  });
  const bytes = Buffer.from(stdout.trim(), 'base64');
  return validPng(bytes) ? bytes : null;
}

const cacheFile = id => path.join(cacheDir, id + '.json');

async function loadCachedIcon(id) {
  const file = cacheFile(id);
  const info = await stat(file);
  if (!info.isFile() || info.size > maxIconBytes * 2) return null;
  const { key, png } = JSON.parse(await readFile(file, 'utf8'));
  if (!/^[a-f0-9]{64}$/.test(key) || typeof png !== 'string') return null;
  const bytes = Buffer.from(png, 'base64');
  return validPng(bytes) ? { key, bytes } : null;
}

export function cachedIcon(id) {
  if (!cached.has(id)) cached.set(id, loadCachedIcon(id).catch(() => null));
  return cached.get(id);
}

function drainQueue() {
  while (active < 2 && queue.length) {
    active += 1;
    const { extract, resolve } = queue.shift();
    void extract().catch(() => null).then(resolve).finally(() => {
      active -= 1;
      drainQueue();
    });
  }
}

async function extractAndCache(installation, harness, job) {
  const { id } = harness;
  if (pending.get(id) !== job) return null;
  const logo = harness.msix ? await packageIcon(installation, harness.msix.appId).catch(() => null) : null;
  const bytes = logo ?? await executableIcon(installation.exeFile).catch(() => null);
  if (!bytes || pending.get(id) !== job) return null;

  const entry = { key: job.key, bytes };
  cached.set(id, Promise.resolve(entry));
  try {
    await mkdir(cacheDir, { recursive: true });
    await writeAtomic(cacheFile(id), JSON.stringify({ key: job.key, png: bytes.toString('base64') }) + '\n');
  } catch (error) {
    console.warn(`[RTL ES] Could not save the ${harness.title} icon cache: ${error.message}`);
  }
  return entry;
}

export async function observeInstallationIcon(installation, harness) {
  const { id } = harness;
  const previous = await cachedIcon(id);
  if (process.platform !== 'win32' || !installation?.productVerified || !installation.exeFile) return previous?.key ?? null;
  const { exeFile, version } = installation;
  const info = await stat(exeFile).catch(() => null);
  if (!info?.isFile()) return previous?.key ?? null;
  const key = createHash('sha256').update(JSON.stringify([exeFile.toLowerCase(), version, info.size, info.mtimeMs])).digest('hex');
  if (previous?.key === key) return key;

  const last = pending.get(id);
  if (last?.key !== key || (last.retryAt && Date.now() >= last.retryAt)) {
    const job = { key, retryAt: 0 };
    pending.set(id, job);
    job.result = Promise.resolve(last?.result).then(() => new Promise(resolve => {
      queue.push({ extract: () => extractAndCache(installation, harness, job), resolve });
      drainQueue();
    })).then(entry => {
      if (!entry) job.retryAt = Date.now() + 30000;
      return entry;
    });
  }
  return key;
}

export async function getPanelIcon(id, key) {
  const previous = await cachedIcon(id);
  if (previous && (!key || previous.key === key)) return previous;
  const job = pending.get(id);
  return job && (!key || job.key === key) ? await job.result ?? previous : previous;
}
