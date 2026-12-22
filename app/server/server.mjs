import { execFile } from 'node:child_process';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { browseInstallation, discoverInstallation, samePath, selectInstallation } from './discovery.mjs';
import { fontStatus, installFonts, uninstallFonts } from './fonts.mjs';
import { createInstaller, getHarness, harnesses, normalizeInstallPath } from './install.mjs';
import { cachedIcon, getPanelIcon, observeInstallationIcon } from './icons.mjs';
import { getSettings, getUiPreferences, savePreferences, saveUiPreferences, setAutoRepairPath, uiThemes } from './state.mjs';
import { createPatchMaintenance, managedPatchPath, stopManagingPatch } from './auto-repair.mjs';
import { chromeProfiles, openWebChat } from './web-chat.mjs';
import { activeCodexDirectory } from '../harnesses/codex/codex.mjs';
import { qwenWorkCurrentInstall } from '../harnesses/qwenwork/qwenwork-compat.mjs';
import config from '../inject/config.cjs';

const host = '127.0.0.1';
const nonce = randomBytes(32).toString('hex');

// Static assets use a fixed route table. App icons come from an installation already verified by discovery.
const appDir = fileURLToPath(new URL('..', import.meta.url));
const mimeTypes = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf' };
const routes = new Map();
const listFiles = (dir, extensions) => readdirSync(path.join(appDir, dir), { withFileTypes: true })
  .filter(entry => entry.isFile() && extensions.includes(path.extname(entry.name))).map(entry => entry.name);
const addRoute = (route, file) => routes.set(route, [file, mimeTypes[path.extname(file)]]);
addRoute('/', 'panel/index.html');
for (const name of listFiles('panel', ['.html', '.css', '.js', '.svg'])) addRoute('/' + name, 'panel/' + name);
for (const name of listFiles('panel/i18n', ['.json'])) addRoute('/i18n/' + name, 'panel/i18n/' + name);
addRoute('/chat.css', 'inject/chat.css');
addRoute('/renderer.js', 'inject/renderer.js');
for (const font of config.catalog) for (const [file] of font.faces) addRoute('/fonts/' + encodeURI(file), 'fonts/' + file);
// IRANYekan Web is proprietary: it is NOT in the catalog and never embedded in patches. The owner's own copies in app/fonts/iranyekan
// are served to this local panel only, so the live preview shows the real font even when the browser was started before the fonts
// were installed in Windows (browsers read the system font list once, at start). Weight comes from the file name.
const iranWeights = { thin: 100, extralight: 200, light: 300, regular: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800, black: 900, extrablack: 950 };
let iranFaces = [];
try {
  iranFaces = listFiles('fonts/iranyekan', ['.ttf']).map(file => [file, iranWeights[file.toLowerCase().replace(/^iranyekanweb/, '').replace(/\.ttf$/, '')] ?? 400]);
} catch { /* folder removed before publishing: the option then relies on the Windows font only */ }
for (const [file] of iranFaces) addRoute('/fonts/iranyekan/' + encodeURI(file), 'fonts/iranyekan/' + file);
// @font-face rules for the panel and its live preview come from the same catalog the patches use.
const fontFaceCss = config.catalog.flatMap(font => font.faces.map(([file, weight]) =>
  `@font-face{font-family:"RTL ES ${font.id}";src:url("./fonts/${encodeURI(file)}") format("${file.endsWith('.otf') ? 'opentype' : 'truetype'}");font-weight:${weight};font-display:swap;}`)).concat(iranFaces.map(([file, weight]) =>
  `@font-face{font-family:"IRANYekanWeb";src:url("./fonts/iranyekan/${encodeURI(file)}") format("truetype");font-weight:${weight};font-display:swap;}`)).join('\n') + '\n';
const languages = () => JSON.parse(readFileSync(path.join(appDir, 'panel/i18n/languages.json'), 'utf8'));
const harnessList = () => Promise.all(Object.values(harnesses).map(async ({ id, title, executable, testedVersion, patchRevision, kind }) =>
  ({ id, title, executable, testedVersion, patchRevision: patchRevision ?? null, kind, iconKey: (await cachedIcon(id))?.key ?? null })));

function send(response, status, data, mime = 'application/json; charset=utf-8', cacheControl = 'no-store') {
  response.writeHead(status, {
    'Content-Type': mime,
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'",
  });
  response.end(Buffer.isBuffer(data) ? data : JSON.stringify(data));
}

async function readJson(request, limit) {
  if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') throw new Error('Expected application/json.');
  const parts = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) throw new Error('Request is too large.');
    parts.push(chunk);
  }
  return JSON.parse(Buffer.concat(parts).toString('utf8'));
}

function authorized(request, origin) {
  const token = request.headers['x-rtl-es-token'];
  return request.headers.origin === origin && typeof token === 'string' &&
    token.length === nonce.length && /^[a-f0-9]+$/.test(token) &&
    timingSafeEqual(Buffer.from(token), Buffer.from(nonce));
}

let busy = false;
const selections = new Map();
const discovery = new Map();

async function withProcesses(id, result) {
  const { installation } = result;
  const icon = observeInstallationIcon(installation, getHarness(id));
  if (!installation.productVerified || installation.delivery) {
    return { ...result, installation: { ...installation, iconKey: await icon } };
  }
  const [processes, managed, iconKey] = await Promise.all([
    createInstaller(installation.installDir, id).processes().catch(() => ({ matched: 0, unknown: 1 })),
    managedPatchPath(id),
    icon,
  ]);
  return { ...result, installation: { ...installation, iconKey, processes, autoRepair: Boolean(managed && samePath(managed, installation.installDir)) } };
}

async function scan(id) {
  if (!discovery.has(id)) {
    const pending = discoverInstallation(id).then(result => withProcesses(id, result)).then(result => {
      selections.set(id, result);
      return result;
    }).finally(() => discovery.delete(id));
    discovery.set(id, pending);
  }
  return discovery.get(id);
}

async function selectedStatus(id) {
  const current = selections.get(id);
  if (!current) return scan(id);
  const { installDir, source } = current.installation;
  if (busy) return current;
  if (id === 'codex' && source !== 'override' && source !== 'manual') {
    const active = await activeCodexDirectory();
    if (selections.get(id) !== current || busy) return selections.get(id);
    if (active && (!installDir || !samePath(active, installDir))) return scan(id);
  }
  if (!installDir) return current;
  if (id === 'qwenwork' && source !== 'manual' && source !== 'override') {
    const active = await qwenWorkCurrentInstall(installDir);
    if (selections.get(id) !== current || busy) return selections.get(id);
    if (active && !samePath(installDir, active)) return scan(id);
  }
  const status = await createInstaller(installDir, id).status({ inspectExe: true });
  if (id === 'codex' && !status.productVerified && source !== 'override' &&
      selections.get(id) === current && !busy) return scan(id);
  const result = await withProcesses(id, { ...current, installation: { ...status, source } });
  if (selections.get(id) !== current || busy) return selections.get(id);
  selections.set(id, result);
  return result;
}

function target(data) {
  const { id } = getHarness(data?.harness);
  const location = selections.get(id)?.installation.installDir;
  if (!location || !data?.path || !samePath(location, normalizeInstallPath(data.path, id))) {
    throw new Error('Select and verify the installation path first.');
  }
  return createInstaller(location, id);
}

async function select(id, location) {
  const installation = await selectInstallation(id, location);
  const others = (selections.get(id)?.candidates ?? []).filter(item => !samePath(item.path, installation.installDir));
  const result = await withProcesses(id, { installation, candidates: [{
    path: installation.installDir, source: installation.source, version: installation.version, state: installation.state,
  }, ...others] });
  selections.set(id, result);
  return result;
}

async function changeInstallation(data, action) {
  const result = await target(data)[action]();
  const { id } = getHarness(data.harness);
  if (action === 'restore') await stopManagingPatch(id, result.status.installDir);
  const previous = selections.get(id);
  const refreshed = await withProcesses(id, { ...previous, installation: { ...result.status, source: previous.installation.source } });
  selections.set(id, refreshed);
  return { ...result, status: refreshed.installation };
}

const actions = new Map([
  ['/api/scan', data => scan(getHarness(data.harness).id)],
  ['/api/select', data => select(getHarness(data.harness).id, data.path)],
  ['/api/browse', async data => {
    const { id } = getHarness(data.harness);
    const location = await browseInstallation(id, selections.get(id)?.installation.installDir);
    return location ? select(id, location) : { canceled: true };
  }],
  ['/api/save', data => {
    const { id, diagnosticsOnly } = getHarness(data.harness);
    if (diagnosticsOnly) throw new Error('This harness does not support appearance settings.');
    return selections.get(id)?.installation.installDir ? target(data).saveSettings(data.settings) : savePreferences(id, data.settings);
  }],
  ['/api/install', data => changeInstallation(data, 'install')],
  ['/api/restore', data => changeInstallation(data, 'restore')],
  ['/api/auto-repair', async data => {
    const { id, kind } = getHarness(data.harness);
    if (kind !== 'patch' || typeof data.enabled !== 'boolean') throw new Error('Invalid automatic reapply setting.');
    const status = await target(data).status();
    if (!status.productVerified) throw new Error('Select a verified harness installation.');
    if (data.enabled) await setAutoRepairPath(id, status.installDir);
    else await stopManagingPatch(id, status.installDir);
    const result = await withProcesses(id, { ...selections.get(id), installation: { ...status, source: selections.get(id).installation.source } });
    selections.set(id, result);
    return result;
  }],
  ['/api/claude-snippet', data => {
    if (data.harness !== 'claude') throw new Error('Select Claude Desktop.');
    return target(data).snippet(data.settings, data.reset === true);
  }],
  ['/api/workbuddy-snippet', data => {
    if (data.harness !== 'workbuddy') throw new Error('Select WorkBuddy AI.');
    return target(data).snippet(data.settings, data.reset === true);
  }],
  ['/api/hermes-snippet', data => {
    if (data.harness !== 'hermes') throw new Error('Select Hermes Agent.');
    return target(data).snippet(data.settings, data.reset === true);
  }],
  ['/api/workbuddy-devtools', data => {
    if (data.harness !== 'workbuddy' || typeof data.enabled !== 'boolean') throw new Error('Invalid WorkBuddy AI DevTools setting.');
    return target(data).setDevTools(data.enabled);
  }],
  ['/api/codex-theme', data => {
    if (data.harness !== 'codex') throw new Error('Select Codex Desktop.');
    return target(data).theme(data.theme, data.settings);
  }],
  ['/api/codex-display', async data => {
    if (data.harness !== 'codex') throw new Error('Select Codex Desktop.');
    return target(data).launchDisplay(data.settings);
  }],
  ['/api/launch', async data => { await target(data).launch(); return { launched: true }; }],
  ['/api/web-chat', async data => { await openWebChat(data.harness, data.profile, data.mode); return { launched: true }; }],
  ['/api/close', async data => {
    const installer = target(data);
    const { id } = getHarness(data.harness);
    const processes = await installer.close(data.force === true);
    const current = selections.get(id);
    const result = { ...current, installation: { ...current.installation, processes } };
    selections.set(id, result);
    return result;
  }],
  ['/api/fonts-install', async () => installFonts({ force: true })],
  ['/api/preferences', async data => {
    const patch = {};
    if (data?.language !== undefined) {
      if (!languages().some(item => item.code === data.language)) throw new Error('Unknown interface language.');
      patch.language = data.language;
    }
    if (data?.theme !== undefined) {
      if (!uiThemes.includes(data.theme)) throw new Error('Unknown interface theme.');
      patch.theme = data.theme;
    }
    return saveUiPreferences(patch);
  }],
]);

const server = createServer(async (request, response) => {
  const address = host + ':' + server.address().port;
  const origin = 'http://' + address;
  if (request.headers.host !== address) {
    send(response, 403, { error: 'Open the panel using its local address.' });
    return;
  }
  try {
    const url = new URL(request.url, origin);
    const route = url.pathname;
    if (request.method === 'GET') {
      const icon = /^\/icons\/([a-z0-9]+)\.png$/.exec(route);
      if (icon && Object.hasOwn(harnesses, icon[1])) {
        const id = icon[1];
        const key = url.searchParams.get('v');
        const cached = await getPanelIcon(id, key);
        if (cached && (!key || key === cached.key)) {
          send(response, 200, cached.bytes, 'image/png', key ? 'private, max-age=31536000, immutable' : 'no-store');
        } else send(response, 404, { error: 'Installation icon is unavailable.' });
        return;
      }
      if (route === '/api/state' || route === '/api/installation') {
        const { id } = getHarness(url.searchParams.get('harness') || 'antigravity');
        const result = await selectedStatus(id);
        if (route.endsWith('/installation')) {
          send(response, 200, result);
        } else {
          const dir = result.installation.installDir;
          const settings = dir ? await createInstaller(dir, id).preferences() : await getSettings(id);
          send(response, 200, { token: nonce, settings, ...result });
        }
        return;
      }
      if (route === '/fonts.css') {
        send(response, 200, Buffer.from(fontFaceCss), mimeTypes['.css']);
        return;
      }
      if (route === '/api/fonts') {
        send(response, 200, { ...fontStatus(), busy: fontJob !== null });
        return;
      }
      if (route === '/api/web-chat-profiles') {
        send(response, 200, { profiles: await chromeProfiles(url.searchParams.get('harness')) });
        return;
      }
      if (route === '/api/harnesses') {
        send(response, 200, { harnesses: await harnessList(), languages: languages(), preferences: await getUiPreferences(), token: nonce });
        return;
      }
      const asset = routes.get(route);
      if (asset) {
        let body = await readFile(path.join(appDir, asset[0]));
        if (asset[0] === 'panel/index.html') {
          const preferences = await getUiPreferences();
          const language = languages().find(item => item.code === preferences.language) ?? languages()[0];
          body = Buffer.from(body.toString('utf8').replace('<html lang="en" dir="ltr">',
            `<html lang="${language.code}" dir="${language.dir}" data-theme="${preferences.theme}">`));
        }
        send(response, 200, body, asset[1]);
        return;
      }
    }
    if (request.method === 'POST' && actions.has(route)) {
      if (!authorized(request, origin)) {
        send(response, 403, { error: 'The local panel request was rejected.' });
        return;
      }
      if (busy) {
        send(response, 409, { error: 'Another panel action is still running.' });
        return;
      }
      busy = true;
      try {
        const data = await readJson(request, 8192);
        send(response, 200, await actions.get(route)(data));
      } finally {
        busy = false;
      }
      return;
    }
    send(response, 404, { error: 'Page not found.' });
  } catch (error) {
    if (!response.headersSent) send(response, 400, { error: error.message, launchLog: error.launchLog });
  }
});

server.requestTimeout = 12000;
server.headersTimeout = 8000;
server.keepAliveTimeout = 1500;

// First start (or a new machine / changed font set): install the bundled fonts for this Windows user. See fonts.mjs.
let fontJob = null;
function ensureFonts() {
  fontJob = installFonts().then(result => {
    if (result.state === 'unsupported') return;
    console.log(result.changed
      ? `Fonts: installed for this Windows account (${result.installed ?? 0} new, ${result.unchanged ?? 0} already there). Restart apps that were open to see them.`
      : 'Fonts: already installed for this Windows account (fingerprint matches).');
    if (result.failed?.length) console.warn('Fonts that could not be installed: ' + result.failed.join(', '));
  }).catch(error => console.warn('Fonts: installation failed: ' + error.message)).finally(() => { fontJob = null; });
}

const maintainPatches = createPatchMaintenance(async action => {
  if (busy) return;
  busy = true;
  try { await action(); } finally { busy = false; }
});
let maintaining = false;
async function checkForUpdates() {
  if (busy || maintaining) return;
  maintaining = true;
  try { await maintainPatches(); } finally { maintaining = false; }
}

const command = process.argv[2];
const commands = { status: 'status', install: 'install', restore: 'restore', launch: 'launch', display: 'launchDisplay', check: 'validate' };
if (command === 'fonts') {
  const action = process.argv[3] ?? 'status';
  try {
    if (!['status', 'install', 'reinstall', 'uninstall'].includes(action)) throw new Error('Usage: node app/server/server.mjs fonts [status | install | reinstall | uninstall]');
    const result = action === 'status' ? fontStatus() : action === 'uninstall' ? await uninstallFonts() : await installFonts({ force: action === 'reinstall' });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
} else if (command) {
  const argv = process.argv.slice(3);
  const options = new Map();
  let invalid = !Object.hasOwn(commands, command) || argv.length % 2 !== 0;
  for (let i = 0; i < argv.length; i += 2) {
    if (!['--path', '--harness'].includes(argv[i]) || !argv[i + 1] || options.has(argv[i])) invalid = true;
    options.set(argv[i], argv[i + 1]);
  }
  if (invalid) {
    console.error('Usage: node app/server/server.mjs [status | install | restore | launch | display | check] [--harness ' + Object.keys(harnesses).join(' | ') + '] [--path "C:/path/to/app"]');
    process.exitCode = 2;
  } else {
    try {
      const { id } = getHarness(options.get('--harness'));
      if (command === 'display' && id !== 'codex') throw new Error('The display command is available for Codex Desktop.');
      const location = options.get('--path');
      const result = location ? null : await discoverInstallation(id);
      const dir = location || result?.installation.installDir;
      if (!dir && command !== 'status') throw new Error('Select an installation in the panel or pass --path.');
      const output = dir ? await createInstaller(dir, id)[commands[command]](command === 'display' ? undefined : { inspectExe: true }) : result;
      if (command === 'install') {
        const key = await observeInstallationIcon(output?.status, getHarness(id));
        if (key) await getPanelIcon(id, key);
      }
      if (command === 'restore' && output?.status?.installDir) await stopManagingPatch(id, output.status.installDir);
      console.log(JSON.stringify(output ?? { launched: true }, null, 2));
    } catch (error) {
      console.error(error.message);
      if (error.launchLog) console.error(error.launchLog);
      process.exitCode = 1;
    }
  }
} else {
  server.on('error', error => { console.error(error.message); process.exitCode = 1; });
  server.listen(Number(process.env.RTL_ES_PORT) || 0, host, () => {
    const url = 'http://' + host + ':' + server.address().port + '/';
    console.log('RTL Font Agent Harness: ' + url);
    console.log('Keep this window open while using the panel. Press Ctrl+C to stop it.');
    ensureFonts();
    if (process.platform === 'win32') {
      void checkForUpdates();
      setInterval(checkForUpdates, 15000).unref();
    }
    if (process.platform === 'win32' && process.env.RTL_ES_NO_BROWSER !== '1') {
      execFile('rundll32.exe', ['url.dll,FileProtocolHandler', url], { windowsHide: true }, error => {
        if (error) console.log('Open the printed URL in your browser.');
      });
    }
  });
}
