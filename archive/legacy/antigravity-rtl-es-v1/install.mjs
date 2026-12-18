import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { constants as fileAccess, promises as fs } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { Script } from 'node:vm';
import { appendToArchive, readArchive, sha256 } from './asar.mjs';
import { addHubHook, hubModule, inspectHub } from './hub-compat.mjs';
import config from './config.cjs';

const exec = promisify(execFile);
const project = path.dirname(fileURLToPath(import.meta.url));
const localSettings = path.join(project, 'settings.json');
const locationDir = path.resolve(process.env.RTL_ES_STATE_DIR ||
  path.join(process.env.LOCALAPPDATA || path.join(homedir(), 'AppData', 'Local'), 'RTL ES', 'Antigravity'));
const locationFile = path.join(locationDir, 'installation.json');
const archiveFolder = 'dist/rtl-es';
const metadataFile = archiveFolder + '/patch.json';
const patchRevision = 2;
const testedVersion = '2.34.0';
const hashFormat = /^[a-f0-9]{64}$/;
const compatibilityMessages = {
  'hub-origin': 'The app’s trusted local Hub origin could not be verified.',
  'hub-window': 'The Antigravity Hub window factory could not be located.',
  'hub-contents': 'The Antigravity Hub WebContents binding is missing or ambiguous.',
  'archive-protected': 'This Antigravity executable does not permit replacing the app archive.',
};

export function normalizeInstallPath(input) {
  if (typeof input !== 'string') throw new Error('Enter an absolute Windows installation path.');
  const value = input.trim().replace(/^"(.*)"$/, '$1');
  if (value.length > 1024 || !/^[a-z]:[\\/]/i.test(value) || /[:"?*<>|\x00-\x1f]/.test(value.slice(2))) {
    throw new Error('Enter an absolute Windows installation path.');
  }
  let directory = path.win32.normalize(value);
  if (/^antigravity\.exe$/i.test(path.win32.basename(directory))) directory = path.win32.dirname(directory);
  const root = path.win32.parse(directory).root;
  return directory.length > root.length ? directory.replace(/[\\/]+$/, '') : directory;
}

async function readOptional(file) {
  try {
    return await fs.readFile(file);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

async function writeAtomic(file, bytes) {
  const temp = file + '.' + randomUUID() + '.tmp';
  const handle = await fs.open(temp, 'wx', 0o600);
  try {
    try {
      await handle.writeFile(bytes);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await fs.rename(temp, file);
  } finally {
    await fs.rm(temp, { force: true });
  }
}

function parseArchive(bytes) {
  const archive = readArchive(bytes);
  const pkg = JSON.parse(archive.get('package.json')?.toString() || '{}');
  if (pkg.name !== 'antigravity' || pkg.main !== 'dist/main.js' || !/^2\.\d+\.\d+/.test(pkg.version)) {
    throw new Error('This archive is not a compatible Antigravity Desktop 2.x build.');
  }
  const marker = archive.get(metadataFile);
  const patch = marker ? JSON.parse(marker.toString()) : null;
  if (patch && (!hashFormat.test(patch.originalHash) || patch.appVersion !== pkg.version)) {
    throw new Error('The installed RTL ES patch metadata is invalid.');
  }
  return { archive, version: pkg.version, patch };
}

export async function getSettings() {
  const bytes = await readOptional(localSettings);
  return bytes ? config.normalize(JSON.parse(bytes.toString())) : config.defaults;
}

export async function savePreferences(input) {
  const settings = config.normalize(input);
  if (settings.font === 'custom' && !settings.customFont) throw new Error('Enter the name of an installed Windows font.');
  await writeAtomic(localSettings, JSON.stringify(settings, null, 2) + '\n');
  return { settings, installed: false };
}

export async function savedInstallPath() {
  const bytes = await readOptional(locationFile);
  if (!bytes) return null;
  try {
    return normalizeInstallPath(JSON.parse(bytes.toString()).path);
  } catch {
    return null;
  }
}

export async function rememberInstallPath(dir) {
  await fs.mkdir(locationDir, { recursive: true });
  await writeAtomic(locationFile, JSON.stringify({ path: normalizeInstallPath(dir) }, null, 2) + '\n');
}

export function createInstaller(dir) {
  const installDir = normalizeInstallPath(dir);
  const resources = path.join(installDir, 'resources');
  const archiveFile = path.join(resources, 'app.asar');
  const exeFile = path.join(installDir, 'Antigravity.exe');
  const activeSettings = path.join(resources, 'rtl-es-settings.json');
  const lockFile = path.join(resources, 'rtl-es.install.lock');

  async function windowsExecutable() {
    const file = await fs.open(exeFile, 'r');
    try {
      const header = Buffer.alloc(64);
      if ((await file.read(header, 0, header.length, 0)).bytesRead !== header.length ||
          header.toString('ascii', 0, 2) !== 'MZ') return false;
      const offset = header.readUInt32LE(60);
      const signature = Buffer.alloc(4);
      await file.read(signature, 0, signature.length, offset);
      return signature.toString('hex') === '50450000';
    } finally {
      await file.close();
    }
  }

  function backupPath(hash) {
    if (!hashFormat.test(hash)) throw new Error('Invalid backup checksum.');
    return path.join(resources, `app.asar.rtl-es-${hash}.bak`);
  }

  async function readBackup(originalHash) {
    const file = backupPath(originalHash);
    const bytes = await readOptional(file);
    if (!bytes) throw new Error('The matching original app.asar backup is missing.');
    if (sha256(bytes) !== originalHash) throw new Error('The matching original app.asar backup failed verification.');
    return { file, bytes };
  }

  async function buildArchive(original, bytes) {
    const hub = inspectHub(original.archive);
    if (hub.reason) throw new Error(compatibilityMessages[hub.reason]);
    const patchedSource = addHubHook(hub);
    new Script(patchedSource, { filename: hubModule });
    const additions = ['config.cjs', 'electron-hook.cjs', 'renderer.js', 'chat.css',
      'fonts/Vazirmatn-OFL.txt', 'fonts/Estedad-OFL.txt', 'fonts/Samim-OFL.txt',
      ...Object.values(config.fonts).flatMap(faces => faces.map(([file]) => 'fonts/' + file))];
    const patch = { appVersion: original.version, originalHash: sha256(bytes), revision: patchRevision };
    const files = new Map([
      [hubModule, Buffer.from(patchedSource)],
      [metadataFile, Buffer.from(JSON.stringify(patch))],
    ]);
    for (const file of additions) {
      const content = await fs.readFile(path.join(project, file));
      if (/\.c?js$/.test(file)) new Script(content.toString(), { filename: file });
      files.set(archiveFolder + '/' + file, content);
    }
    const patched = appendToArchive(original.archive, files);
    const { archive } = parseArchive(patched);
    for (const [name, content] of files) {
      if (!archive.get(name)?.equals(content)) throw new Error(`Generated patch failed verification: ${name}`);
    }
    return patched;
  }

  async function embeddingDisabled() {
    const signature = Buffer.from('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX');
    const file = await fs.open(exeFile, 'r');
    try {
      const chunk = Buffer.alloc(4 * 1024 * 1024 + 48);
      let position = 0;
      let overlap = 0;
      while (true) {
        const { bytesRead } = await file.read(chunk, overlap, chunk.length - overlap, position);
        if (!bytesRead) return false;
        const data = chunk.subarray(0, overlap + bytesRead);
        const index = data.indexOf(signature);
        const start = index + signature.length;
        // Fuse version 1, option index 4: EnableEmbeddedAsarIntegrityValidation.
        if (index >= 0 && start + 7 <= data.length && data[start] === 1 && data[start + 1] >= 5) {
          return data[start + 6] === 0x30;
        }
        overlap = Math.min(48, data.length);
        data.copy(chunk, 0, data.length - overlap);
        position += bytesRead;
      }
    } finally {
      await file.close();
    }
  }

  async function appRunning() {
    if (process.platform !== 'win32') throw new Error('This patch targets Windows Antigravity Desktop.');
    const query = '$target = $env:RTL_ES_TARGET_EXE; if (Get-Process -Name Antigravity -ErrorAction SilentlyContinue | Where-Object { -not $_.Path -or $_.Path -eq $target }) { [Console]::Write("1") }';
    const { stdout } = await exec('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', query], {
      windowsHide: true, timeout: 8000, env: { ...process.env, RTL_ES_TARGET_EXE: exeFile },
    });
    return stdout.trim() === '1';
  }

  async function checkWritable() {
    try {
      await fs.access(resources, fileAccess.W_OK);
    } catch (error) {
      throw new Error('Write access to the Antigravity resources folder is required.', { cause: error });
    }
  }

  async function withLock(action) {
    await checkWritable();
    let handle;
    try {
      handle = await fs.open(lockFile, 'wx', 0o600);
    } catch (error) {
      if (error.code === 'EEXIST') throw new Error('Another RTL ES install or restore is in progress.');
      throw error;
    }
    try {
      return await action();
    } finally {
      await handle.close();
      await fs.rm(lockFile, { force: true });
    }
  }

  async function replaceArchive(current, next) {
    if (await appRunning()) throw new Error('Close Antigravity completely before installing or restoring.');
    if (!(await fs.readFile(archiveFile)).equals(current)) {
      throw new Error('Antigravity changed on disk. Refresh the panel before trying again.');
    }
    await writeAtomic(archiveFile, next);
  }

  async function status({ inspectExe = false } = {}) {
    const common = { installDir, exeFile, archiveFile, testedVersion, revision: patchRevision };
    try {
      const [exe, archiveStat] = await Promise.all([
        fs.stat(exeFile).catch(error => { if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null; throw error; }),
        fs.stat(archiveFile).catch(error => { if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null; throw error; }),
      ]);
      if (!exe?.isFile() || !archiveStat?.isFile() || !await windowsExecutable()) return { ...common, state: 'missing' };
      if (archiveStat.size < 16 || archiveStat.size > 256 * 1024 * 1024) {
        return { ...common, state: 'unsupported', detail: 'The app archive has an unsupported size.' };
      }
      const info = parseArchive(await fs.readFile(archiveFile));
      let reason = info.patch ? undefined : inspectHub(info.archive).reason;
      if (!info.patch && !reason && inspectExe && !await embeddingDisabled()) reason = 'archive-protected';
      return {
        ...common,
        version: info.version,
        productVerified: true,
        state: info.patch ? 'installed' : reason ? 'unsupported' : 'ready',
        reason,
        detail: compatibilityMessages[reason],
        backup: info.patch ? backupPath(info.patch.originalHash) : null,
        backupVerified: info.patch ? Boolean(await readBackup(info.patch.originalHash).catch(() => null)) : false,
        installedRevision: info.patch?.revision ?? null,
      };
    } catch (error) {
      return { ...common, state: 'unsupported', detail: error.message };
    }
  }

  function settingsBytes(settings) {
    return Buffer.from(JSON.stringify(settings, null, 2) + '\n');
  }

  async function saveSettings(input) {
    const settings = config.normalize(input);
    if (settings.font === 'custom' && !settings.customFont) throw new Error('Enter the name of an installed Windows font.');
    const bytes = settingsBytes(settings);
    const current = await status();
    const installed = current.state === 'installed';
    if (installed) await withLock(() => writeAtomic(activeSettings, bytes));
    await writeAtomic(localSettings, bytes);
    return { settings, installed };
  }

  async function install() {
    return withLock(async () => {
      if (await appRunning()) throw new Error('Close Antigravity completely before installing or restoring.');
      const verified = await status();
      if (!verified.productVerified) throw new Error('This location is not a verified Antigravity Desktop installation.');
      const current = await fs.readFile(archiveFile);
      if (!(await embeddingDisabled())) {
        throw new Error(compatibilityMessages['archive-protected']);
      }
      const info = parseArchive(current);
      const base = info.patch ? (await readBackup(info.patch.originalHash)).bytes : current;
      const original = info.patch ? parseArchive(base) : info;
      if (original.patch) throw new Error('The backup is not an original Antigravity archive.');
      const patched = await buildArchive(original, base);
      const hash = sha256(base);
      const backup = backupPath(hash);
      const existing = await readOptional(backup);
      if (!existing) await writeAtomic(backup, base);
      await readBackup(hash);
      await writeAtomic(activeSettings, settingsBytes(await getSettings()));
      if (!current.equals(patched)) await replaceArchive(current, patched);
      return { status: await status(), changed: !current.equals(patched) };
    });
  }

  async function restore() {
    return withLock(async () => {
      const current = await fs.readFile(archiveFile);
      const info = parseArchive(current);
      if (!info.patch) return { status: await status(), changed: false };
      const backup = await readBackup(info.patch.originalHash);
      await replaceArchive(current, backup.bytes);
      return { status: await status(), changed: true };
    });
  }

  async function launch() {
    const current = await status();
    if (!current.productVerified) throw new Error('This location is not a verified Antigravity Desktop installation.');
    const child = spawn(exeFile, [], { cwd: installDir, detached: true, stdio: 'ignore' });
    await new Promise((resolve, reject) => {
      child.once('spawn', resolve);
      child.once('error', reject);
    });
    child.unref();
  }

  async function validate() {
    const bytes = await fs.readFile(archiveFile);
    const installed = parseArchive(bytes);
    const base = installed.patch ? (await readBackup(installed.patch.originalHash)).bytes : bytes;
    const original = parseArchive(base);
    if (!(await embeddingDisabled())) throw new Error(compatibilityMessages['archive-protected']);
    const patched = await buildArchive(original, base);
    return { version: original.version, originalBytes: base.length, patchedBytes: patched.length, profile: 'Windows Desktop Hub' };
  }

  return { status, install, restore, launch, saveSettings, validate };
}
