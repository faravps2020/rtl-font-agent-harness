'use strict';

const fs = require('node:fs');
const { homedir } = require('node:os');
const path = require('node:path');
const { defaults, fonts, normalize } = require('./config.cjs');

const renderer = fs.readFileSync(path.join(__dirname, 'renderer.js'), 'utf8');
const stylesheet = fs.readFileSync(path.join(__dirname, 'chat.css'), 'utf8');
const assets = new Map();
const attached = new WeakSet();
const panelWorld = 1977;

function readSettings(settingsFile, harness = '') {
  try {
    const raw = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
    return { settings: normalize(raw, harness), privateFaces: Array.isArray(raw.privateFaces) ? raw.privateFaces : [] };
  } catch {
    return { settings: harness ? normalize({}, harness) : defaults, privateFaces: [] };
  }
}

function getFontFaces(preset, privateFaces) {
  if (preset === 'iranyekan') return privateFaces.filter(face =>
    /^iranyekan-[a-f0-9]{64}$/.test(face?.file) && /^\d{3}$/.test(face.weight) &&
    typeof face.base64 === 'string' && face.base64.length <= 400000).slice(0, 8);
  return (fonts[preset] ?? []).map(([file, weight]) => {
    if (!assets.has(file)) assets.set(file, fs.readFileSync(path.join(__dirname, 'fonts', file)).toString('base64'));
    return { file, weight, base64: assets.get(file) };
  });
}

function trustedUrl(value, markdown, profile, loopbackProtocol) {
  if (profile && typeof value === 'string' && value.startsWith('file:///')) return new URL(value);
  if (profile?.cursorWorkbench && typeof value === 'string' && value.startsWith('vscode-file://vscode-app/')) return new URL(value);
  if (profile?.localPathPattern && value === 'oc://renderer/index.html') return new URL(value);
  if (profile?.origin && typeof value === 'string' && value.startsWith(profile.origin + '/')) return new URL(value);
  if (markdown) return value === 'dsh-app://app' ? new URL(value) : null;
  if (!Number.isInteger(value) || value < 1 || value > 65535) return null;
  if (loopbackProtocol !== 'https:' && loopbackProtocol !== 'http:') return null;
  return new URL(loopbackProtocol + '//127.0.0.1:' + value);
}

module.exports = function attachRtlEs(contents, getOrigin, markdown = '', profile, loopbackProtocol = 'https:', options = {}) {
  if (attached.has(contents)) return;
  if (markdown && !/^[a-zA-Z_][\w-]{0,95}$/.test(markdown)) return;
  attached.add(contents);
  const harness = typeof options?.harness === 'string' ? options.harness : '';
  const localData = process.env.LOCALAPPDATA || path.join(homedir(), 'AppData', 'Local');
  const settingsFile = profile && !profile.settingsInResources
    ? path.join(process.env.RTL_ES_STATE_DIR || path.join(localData, 'RTL Font Agent Harness'), 'qwenwork-settings.json')
    : path.join(process.resourcesPath, 'rtl-es-settings.json');
  const css = profile ? stylesheet.replaceAll(/__(?:QWEN|RTL)_TEXT_TARGETS__/g, () => profile.targets)
    : markdown ? stylesheet.replaceAll('__DSH_MARKDOWN__', markdown) : stylesheet;
  const localPath = profile?.localPathPattern ? new RegExp(profile.localPathPattern) : null;
  const normalizePath = value => profile?.cursorWorkbench ? decodeURIComponent(value).toLowerCase() : value;
  let documentId = 0;
  let styleDocument = -1;
  let lastSettings = '';
  let queue = Promise.resolve();

  function update() {
    const currentDocument = documentId;
    queue = queue.then(async () => {
      if (contents.isDestroyed() || currentDocument !== documentId) return;
      const expected = trustedUrl(getOrigin(), markdown, profile, loopbackProtocol);
      if (!expected) return;
      const current = new URL(contents.getURL() || 'about:blank');
      if (current.protocol !== expected.protocol || current.host !== expected.host || current.username || current.password ||
          (profile && (localPath ? !localPath.test(current.pathname) : normalizePath(current.pathname) !== normalizePath(expected.pathname)))) return;

      const { settings, privateFaces } = readSettings(settingsFile, harness);
      const serialized = JSON.stringify(settings);
      const faces = getFontFaces(settings.font, privateFaces);
      const version = serialized + faces.map(face => face.file).join(',');
      if (styleDocument !== currentDocument) {
        await contents.insertCSS(css, { cssOrigin: 'user' });
        if (currentDocument !== documentId || contents.isDestroyed()) return;
        styleDocument = currentDocument;
        lastSettings = '';
      }
      if (version === lastSettings) return;
      const guard = 'location.protocol === ' + JSON.stringify(expected.protocol) +
        ' && location.host === ' + JSON.stringify(expected.host) +
        (localPath ? ' && new RegExp(' + JSON.stringify(localPath.source) + ').test(location.pathname)'
          : profile ? ' && ' + (profile.cursorWorkbench ? 'decodeURIComponent(location.pathname).toLowerCase()' : 'location.pathname') +
            ' === ' + JSON.stringify(normalizePath(expected.pathname)) : '');
      const script = 'if (' + guard + ') {\n' + renderer + '\nrtlEsApply(' +
        [serialized, JSON.stringify(faces), JSON.stringify(markdown), ...(profile ? [JSON.stringify(profile)] : [])].join(', ') + ');\n}';
      await contents.executeJavaScriptInIsolatedWorld(panelWorld, [{ code: script }]);
      lastSettings = version;
    }).catch(error => console.warn('[RTL ES] Chat styling:', error.message));
  }

  contents.on('dom-ready', () => {
    documentId += 1;
    update();
  });
  fs.watchFile(settingsFile, { persistent: false, interval: 1000 }, update);
  contents.once('destroyed', () => fs.unwatchFile(settingsFile, update));
};
