import { promises as fs } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { Script } from 'node:vm';
import { readArchive } from '../../server/asar.mjs';
import { msixDesktop } from '../../server/msix.mjs';
import { getSettings, savePreferences, writeAtomic } from '../../server/state.mjs';
import config from '../../inject/config.cjs';

const pluginId = 'rtl-es-hermes';
const marker = /^\/\/ RTL Font Agent Harness: Hermes Desktop plugin r(\d+)\r?\n/;
const appFile = relative => new URL('../../' + relative, import.meta.url);
const loadSource = relative => fs.readFile(appFile(relative), 'utf8');
const missing = error => error.code === 'ENOENT' || error.code === 'ENOTDIR';

async function hermesHome() {
  if (process.env.HERMES_HOME) {
    const configured = path.resolve(process.env.HERMES_HOME);
    const parent = path.dirname(configured);
    return path.basename(parent).toLowerCase() === 'profiles' ? path.dirname(parent) : configured;
  }
  if (process.env.HERMES_DESKTOP_USER_DATA_DIR) {
    return path.resolve(process.env.HERMES_DESKTOP_USER_DATA_DIR, 'hermes-home');
  }
  const accountLocal = path.join(homedir(), 'AppData', 'Local');
  const name = 'hermes' + (process.env.HERMES_DATA_DIR_SUFFIX || '');
  const locations = [path.join(process.env.LOCALAPPDATA || accountLocal, name), path.join(accountLocal, name)];
  if (!process.env.HERMES_DATA_DIR_SUFFIX) locations.push(path.join(homedir(), '.hermes'));
  for (const location of locations) {
    if ((await fs.stat(path.join(location, 'desktop-plugins')).catch(() => null))?.isDirectory()) return location;
  }
  return locations[0];
}

// MSIX enumeration can be restricted. A path from a successful launch is
// only a hint: msixDesktop still checks the manifest, executable and archive.
export async function hermesInstallHints() {
  const file = await fs.open(path.join(await hermesHome(), 'logs', 'desktop.log'), 'r').catch(() => null);
  if (!file) return [];
  try {
    const { size } = await file.stat();
    const tail = Buffer.alloc(Math.min(size, 32768));
    const { bytesRead } = await file.read(tail, 0, tail.length, size - tail.length);
    const matches = tail.toString('utf8', 0, bytesRead).matchAll(
      /([a-z]:\\[^"\r\n]*?\\WindowsApps\\NousResearchInc\.HermesAgent_\d+\.\d+\.\d+\.\d+_(?:x64|arm64)__sznbd6dv1j3v4\\app)\\resources\\agent-payload/gi,
    );
    return [...new Set([...matches].map(match => match[1]).reverse())]
      .map(installPath => ({ path: installPath, source: 'appx' }));
  } finally {
    await file.close();
  }
}

async function readEntry(archive, archiveFile, name) {
  const entry = archive.entry(name);
  if (entry?.unpacked) return fs.readFile(path.join(archiveFile + '.unpacked', name), 'utf8');
  return archive.get(name)?.toString() ?? '';
}

async function inspectHermes(archiveFile) {
  const archive = readArchive(await fs.readFile(archiveFile));
  const pkg = JSON.parse(archive.get('package.json')?.toString() || '{}');
  if (pkg.name !== 'HermesBundled' || pkg.main !== 'dist/electron-main.mjs' || !/^\d+\.\d+\.\d+/.test(pkg.version)) {
    throw new Error('Unrecognized Hermes Desktop archive.');
  }
  const main = await readEntry(archive, archiveFile, pkg.main);
  const chunks = Object.keys(archive.entry('dist')?.files ?? {});
  const mainChunk = chunks.find(name => /^electron-chunk-main-[\w-]+\.mjs$/.test(name));
  const entry = mainChunk ? await readEntry(archive, archiveFile, 'dist/' + mainChunk) : main;
  const names = Object.keys(archive.entry('dist/assets')?.files ?? {});
  let pluginLoader = main.includes('desktop-plugins');
  for (const name of names.filter(name => /^sdk-[\w-]+\.js$/.test(name))) {
    const sdk = await readEntry(archive, archiveFile, 'dist/assets/' + name);
    if (sdk.includes('desktopPluginsRoot') && sdk.includes('plugin.js') && sdk.includes('onDispose')) {
      pluginLoader = true;
      break;
    }
  }
  const targets = ['aui_thread-content', 'aui_assistant-message-content', 'aui_user-message-text',
    'composer-rich-input'];
  const remaining = new Set(targets);
  let width = false;
  for (const name of names.filter(name => /^[\w-]+\.(?:js|css)$/.test(name))) {
    const body = await readEntry(archive, archiveFile, 'dist/assets/' + name);
    for (const token of remaining) if (body.includes(token)) remaining.delete(token);
    if (body.includes('--composer-width')) width = true;
    if (width && !remaining.size) break;
  }
  const layout = width && !remaining.size;
  return { version: pkg.version, snippetReady: layout && entry.includes('installDevToolsShortcut') &&
    entry.includes('openDevTools') && entry.includes('before-input-event'),
    reason: !layout ? 'hermes-layout' : !pluginLoader ? 'hermes-plugin-api' : undefined };
}

async function buildPlugin(settings, revision, snippet = false) {
  const [renderer, css, register, faces] = await Promise.all([
    loadSource('inject/renderer.js'),
    loadSource('harnesses/hermes/hermes-chat.css'),
    loadSource('harnesses/hermes/hermes-plugin.js'),
    Promise.all((config.fonts[settings.font] ?? []).map(async ([file, weight]) => ({
      file, weight, base64: (await fs.readFile(appFile('fonts/' + encodeURI(file)))).toString('base64'),
    }))),
  ]);
  const args = [settings, faces, css].map(value => JSON.stringify(value)).join(', ');
  const header = '// RTL Font Agent Harness: Hermes Desktop plugin r' + revision + '\n';
  const body = header + renderer + '\n' + register;
  const plugin = 'hermesRtlPlugin(' + args + ')';
  if (snippet) {
    const code = `(() => {\n${body}\n
      if (window !== window.top || !document.querySelector('[data-slot="composer-rich-input"], [data-slot="aui_thread-content"]')) {
        throw new Error('Open a Hermes conversation before running this snippet.');
      }
      const key = Symbol.for('rtl-es-hermes-snippet');
      globalThis[key]?.();
      if (document.querySelector('style[data-rtl-es-hermes]')) {
        throw new Error('Disable the RTL Font Agent Harness plugin in Hermes before running this snippet.');
      }
      try {
        ${plugin}.register({ useConstructedSheet: true, onDispose(dispose) {
          globalThis[key] = () => { dispose(); delete globalThis[key]; };
        } });
      } catch (error) {
        globalThis[key]?.();
        throw error;
      }
      return 'Hermes appearance applied';
    })();`;
    new Script(code, { filename: 'RTL-Font-Hermes.js' });
    return code;
  }
  new Script(body + '\n' + plugin + ';\n', { filename: 'hermes-plugin.js' });
  return body + '\nexport default ' + plugin + ';\n';
}

export function createHermesInstaller(installDir, harness) {
  const desktop = msixDesktop(installDir, harness, 'plugin');
  const preferences = () => getSettings(harness.id);

  async function pluginPath() {
    return path.join(await hermesHome(), 'desktop-plugins', pluginId, 'plugin.js');
  }

  async function localPlugin(file) {
    const folder = await fs.lstat(path.dirname(file)).catch(error => { if (!missing(error)) throw error; });
    if (!folder) return {};
    if (!folder.isDirectory() || folder.isSymbolicLink()) return { foreign: true };
    const stat = await fs.lstat(file).catch(error => { if (!missing(error)) throw error; });
    if (!stat) return {};
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 8 * 1024 * 1024) return { foreign: true };
    const bytes = await fs.readFile(file);
    const tag = marker.exec(bytes.toString('utf8', 0, 128));
    return tag ? { revision: Number(tag[1]), bytes } : { foreign: true };
  }

  async function status() {
    const result = await desktop.status();
    if (!result.productVerified) return result;
    const file = await pluginPath();
    const common = { ...result, pluginFile: file };
    try {
      const [present, renderer] = await Promise.all([localPlugin(file), inspectHermes(desktop.archiveFile)]);
      Object.assign(common, { desktopVersion: renderer.version, snippetReady: renderer.snippetReady });
      if (present.foreign) return { ...common, state: 'unsupported', reason: 'hermes-plugin-conflict' };
      if (present.revision) {
        return { ...common, state: 'installed', installedRevision: present.revision,
          needsUpgrade: present.revision < harness.patchRevision };
      }
      if (renderer.reason && renderer.snippetReady) return { ...common, state: 'snippet', delivery: 'snippet' };
      return { ...common, desktopVersion: renderer.version, reason: renderer.reason, state: renderer.reason ? 'unsupported' : 'ready' };
    } catch (error) {
      return { ...common, state: 'unsupported', detail: error.message };
    }
  }

  async function validate() {
    const info = await desktop.verified();
    const renderer = await inspectHermes(desktop.archiveFile);
    if (renderer.reason && !renderer.snippetReady) throw new Error(renderer.reason);
    const settings = await preferences();
    const result = { version: info.version, desktopVersion: renderer.version, profile: harness.profile };
    if (!renderer.reason) result.pluginBytes = Buffer.byteLength(await buildPlugin(settings, harness.patchRevision));
    if (renderer.snippetReady) result.snippetBytes = Buffer.byteLength(await buildPlugin(settings, harness.patchRevision, true));
    return result;
  }

  async function withPlugin(action) {
    const file = await pluginPath();
    const parent = path.dirname(path.dirname(file));
    await fs.mkdir(parent, { recursive: true });
    const lock = path.join(parent, '.rtl-es-hermes.lock');
    const handle = await fs.open(lock, 'wx');
    try {
      const current = await localPlugin(file);
      if (current.foreign) throw new Error('hermes-plugin-conflict');
      return await action(file, current);
    } finally {
      await handle.close();
      await fs.unlink(lock);
    }
  }

  async function install() {
    await desktop.verified();
    const renderer = await inspectHermes(desktop.archiveFile);
    if (renderer.reason) throw new Error(renderer.reason);
    const next = Buffer.from(await buildPlugin(await preferences(), harness.patchRevision));
    const changed = await withPlugin(async (file, current) => {
      if (current.bytes?.equals(next)) return false;
      await fs.mkdir(path.dirname(file), { recursive: true });
      await writeAtomic(file, next);
      return true;
    });
    return { status: await status(), changed };
  }

  async function restore() {
    await desktop.verified();
    const changed = await withPlugin(async (file, current) => {
      if (!current.revision) return false;
      await fs.unlink(file);
      return true;
    });
    return { status: await status(), changed };
  }

  async function saveSettings(input) {
    const result = await savePreferences(harness.id, input);
    if (!(await status()).installedRevision) return result;
    await install();
    return { ...result, installed: true };
  }

  async function snippet(input, reset) {
    await desktop.verified();
    if (!(await inspectHermes(desktop.archiveFile)).snippetReady) throw new Error('Hermes DevTools snippet compatibility was not verified.');
    if (reset) return { code: 'globalThis[Symbol.for("rtl-es-hermes-snippet")]?.();' };
    const { settings } = await savePreferences(harness.id, input);
    return { settings, code: await buildPlugin(settings, harness.patchRevision, true) };
  }

  return { status, launch: desktop.launch, preferences, validate, install, restore, saveSettings, snippet };
}
