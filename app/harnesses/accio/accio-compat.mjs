import { readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';

export const accioEntry = 'out/main/index.js';
const version = /^\d+\.\d+\.\d+$/;
const renderer = 'out/renderer/index.html';
const assets = 'out/renderer/assets';
const mainWindowLoad = /([\w$]+)\?([\w$]+)\.loadURL\([\w$]+\.href\)\.catch\([\w$]+\):\2\.loadFile\(\(0,[\w$]+\.join\)\([\w$]+,"\.\.\/renderer\/index\.html"\),\{query:/g;

export function accioInstallRoot(directory) {
  const versions = path.dirname(directory);
  return version.test(path.basename(directory)) && path.basename(versions).toLowerCase() === 'versions'
    ? path.dirname(versions) : directory;
}

export function resolveAccioRuntime(root) {
  try {
    const { schemaVersion, active } = JSON.parse(readFileSync(path.join(root, 'active.json'), 'utf8'));
    if (schemaVersion !== 1 || typeof active !== 'string' || !version.test(active)) return null;
    const directory = path.join(realpathSync(root), 'versions', active);
    const executable = path.join(directory, 'Accio.exe');
    if (realpathSync(executable).toLowerCase() !== executable.toLowerCase() ||
        realpathSync(path.join(directory, 'resources', 'app.asar')).toLowerCase() !==
        path.join(directory, 'resources', 'app.asar').toLowerCase()) return null;
    return { directory, executable };
  } catch {
    return null;
  }
}

const transcript = '[data-message-scroll-root] [data-message-id]';
const typography = `${transcript} .message-typography`;
const prose = 'p, h1, h2, h3, h4, h5, h6, ul, ol, li, blockquote, table, th, td';
const plainMessage = `${transcript} :is(.whitespace-pre-wrap, [data-process-reply])`;
const editor = ':is([data-session-input-card], [data-chat-input-interaction-layer]) :is([data-lexical-editor], textarea)';
const profile = {
  targets: `${typography}, ${transcript} :is(${prose}), ${plainMessage}, ${editor}, ${editor} p`,
  preferRtlTargets: `${editor}, ${editor} p`,
  attributes: ['data-message-id', 'data-lexical-editor', 'data-virtualized', 'contenteditable', 'class'],
  settingsInResources: true,
};

function hasMarkers(archive, prefix, markers) {
  return Object.keys(archive.entry(assets)?.files ?? {}).some(name => {
    if (!name.startsWith(prefix + '-') || !name.endsWith('.js')) return false;
    const source = archive.get(assets + '/' + name)?.toString() ?? '';
    return markers.every(marker => source.includes(marker));
  });
}

export function inspectAccio(archive) {
  const source = archive.get(accioEntry)?.toString() ?? '';
  const loads = [...source.matchAll(mainWindowLoad)];
  if (loads.length !== 1 || !source.includes('"--phoenix-window-role=main"') ||
      !archive.get(renderer)?.includes('<div id="root"')) return { reason: 'accio-view' };
  if (!hasMarkers(archive, 'message-list', ['data-message-scroll-root', 'data-message-id', 'message-typography', 'max-w-[800px]']) ||
      !hasMarkers(archive, 'use-bottom-stack-height', ['session-chat-input', 'relative isolate mx-auto w-full']) ||
      !hasMarkers(archive, 'desktop-home-chat-input', ['data-session-input-card', 'chat-scroll-sync-input-inner', 'data-chat-input-interaction-layer', 'contentEditable:']) ||
      !hasMarkers(archive, 'vendor-editor', ['data-lexical-editor'])) return { reason: 'accio-layout' };
  const [{ index, 1: devRenderer, 2: window }] = loads;
  return { source, index, devRenderer, window };
}

export function addAccioHook({ source, index, devRenderer, window }) {
  const attach = `(rtlEsAttachAccio(${window}.webContents), ${devRenderer})`;
  return source.slice(0, index) + attach + source.slice(index + devRenderer.length) + '\n' + [
    'function rtlEsAttachAccio(contents) {',
    '  try {',
    '    const file = require("node:path").join(__dirname, "../renderer/index.html");',
    '    const url = require("node:url").pathToFileURL(file).href;',
    '    require("./rtl-es/electron-hook.cjs")(contents, () => url, "", ' + JSON.stringify(profile) + ');',
    '  } catch (error) {',
    '    console.warn("[RTL ES] Unable to initialize Accio chat styling:", error.message);',
    '  }',
    '}',
  ].join('\n');
}
