import { execFile } from 'node:child_process';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { browseInstallation, discoverInstallation, samePath, selectInstallation } from './discovery.mjs';
import { createInstaller, getSettings, normalizeInstallPath, savePreferences } from './install.mjs';

const host = '127.0.0.1';
const nonce = randomBytes(32).toString('hex');
const routes = new Map([
  ['/', ['panel.html', 'text/html; charset=utf-8']],
  ['/panel.html', ['panel.html', 'text/html; charset=utf-8']],
  ['/panel.css', ['panel.css', 'text/css; charset=utf-8']],
  ['/chat.css', ['chat.css', 'text/css; charset=utf-8']],
  ['/panel.js', ['panel.js', 'text/javascript; charset=utf-8']],
  ['/renderer.js', ['renderer.js', 'text/javascript; charset=utf-8']],
  ...['Vazirmatn', 'Estedad', 'Samim', 'Samim-Bold'].map(file => [
    '/fonts/' + file + '.woff2', ['fonts/' + file + '.woff2', 'font/woff2'],
  ]),
]);

function send(response, statusCode, data, mime = 'application/json; charset=utf-8') {
  response.writeHead(statusCode, {
    'Content-Type': mime,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'",
  });
  response.end(typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data));
}

async function readJson(request) {
  const type = request.headers['content-type']?.split(';')[0].trim();
  if (type !== 'application/json') throw new Error('Expected application/json.');
  const parts = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 8192) throw new Error('Request is too large.');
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
let selection;
let discovery;

async function scan() {
  discovery ??= discoverInstallation().then(result => {
    selection = result;
    return result;
  }).finally(() => { discovery = null; });
  return discovery;
}

async function selectedStatus() {
  if (!selection) return scan();
  const current = selection;
  const { installDir, source } = current.installation;
  if (!installDir || busy) return current;
  const status = await createInstaller(installDir).status({ inspectExe: true });
  if (selection !== current || busy) return selection;
  selection = { ...current, installation: { ...status, source } };
  return selection;
}

function target(data) {
  const path = selection?.installation.installDir;
  if (!path || !data?.path || !samePath(path, normalizeInstallPath(data.path))) {
    throw new Error('Select and verify the Antigravity installation path first.');
  }
  return createInstaller(path);
}

async function select(path) {
  const installation = await selectInstallation(path);
  const others = (selection?.candidates ?? []).filter(item => !samePath(item.path, installation.installDir));
  selection = { installation, candidates: [{
    path: installation.installDir, source: installation.source, version: installation.version, state: installation.state,
  }, ...others] };
  return selection;
}

async function changeInstallation(data, action) {
  const result = await target(data)[action]();
  const installation = { ...result.status, source: selection.installation.source };
  selection = { ...selection, installation };
  return { ...result, status: installation };
}

const actions = new Map([
  ['/api/scan', scan],
  ['/api/select', data => select(data?.path)],
  ['/api/browse', async () => {
    const path = await browseInstallation(selection?.installation.installDir);
    return path ? select(path) : { canceled: true };
  }],
  ['/api/save', data => selection?.installation.installDir ? target(data).saveSettings(data.settings) : savePreferences(data?.settings)],
  ['/api/install', data => changeInstallation(data, 'install')],
  ['/api/restore', data => changeInstallation(data, 'restore')],
  ['/api/launch', async data => { await target(data).launch(); return { launched: true }; }],
]);

const server = createServer(async (request, response) => {
  const address = `${host}:${server.address().port}`;
  const origin = `http://${address}`;
  if (request.headers.host !== address) {
    send(response, 403, { error: 'Open the panel using its local address.' });
    return;
  }
  try {
    if (request.method === 'GET') {
      if (request.url === '/api/state') {
        const [settings, result] = await Promise.all([getSettings(), selectedStatus()]);
        send(response, 200, { token: nonce, settings, ...result });
        return;
      }
      if (request.url === '/api/installation') {
        send(response, 200, await selectedStatus());
        return;
      }
      const asset = routes.get(request.url);
      if (asset) {
        send(response, 200, await readFile(new URL(asset[0], import.meta.url)), asset[1]);
        return;
      }
    }
    if (request.method === 'POST' && actions.has(request.url)) {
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
        const data = await readJson(request);
        send(response, 200, await actions.get(request.url)(data));
      } finally {
        busy = false;
      }
      return;
    }
    send(response, 404, { error: 'Page not found.' });
  } catch (error) {
    if (!response.headersSent) send(response, 400, { error: error.message });
  }
});

server.requestTimeout = 12000;
server.headersTimeout = 8000;
server.keepAliveTimeout = 1500;

const command = process.argv[2];
const commands = { status: 'status', install: 'install', restore: 'restore', launch: 'launch', check: 'validate' };
if (command) {
  const [, , , flag, location, ...extra] = process.argv;
  if (!Object.hasOwn(commands, command) || (flag !== undefined && (flag !== '--path' || !location || extra.length))) {
    console.error('Usage: node server.mjs [status | install | restore | launch | check] [--path "C:\\path\\to\\Antigravity.exe"]');
    process.exitCode = 2;
  } else {
    try {
      const result = location ? null : await discoverInstallation();
      const dir = location || result?.installation.installDir;
      if (!dir && command !== 'status') throw new Error('Select an installation in the panel or pass --path.');
      const output = dir
        ? await createInstaller(dir)[commands[command]]({ inspectExe: true })
        : result;
      console.log(JSON.stringify(output ?? { launched: true }, null, 2));
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
} else {
  server.on('error', error => {
    console.error(error.message);
    process.exitCode = 1;
  });
  server.listen(Number(process.env.RTL_ES_PORT) || 0, host, () => {
    const url = `http://${host}:${server.address().port}/`;
    console.log(`RTL ES panel: ${url}`);
    console.log('Keep this window open while using the panel. Press Ctrl+C to stop it.');
    if (process.platform === 'win32' && process.env.RTL_ES_NO_BROWSER !== '1') {
      execFile('rundll32.exe', ['url.dll,FileProtocolHandler', url], { windowsHide: true }, error => {
        if (error) console.log('Open the printed URL in your browser.');
      });
    }
  });
}
