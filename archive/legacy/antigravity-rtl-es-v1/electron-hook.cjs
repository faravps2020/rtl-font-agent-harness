'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { defaults, fonts, normalize } = require('./config.cjs');

const settingsFile = path.join(process.resourcesPath, 'rtl-es-settings.json');
const renderer = fs.readFileSync(path.join(__dirname, 'renderer.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, 'chat.css'), 'utf8');
const assets = new Map();
const attached = new WeakSet();
const panelWorld = 1977;

function readSettings() {
  try {
    return normalize(JSON.parse(fs.readFileSync(settingsFile, 'utf8')));
  } catch {
    return defaults;
  }
}

function getFontFaces(preset) {
  return (fonts[preset] ?? []).map(([file, weight]) => {
    if (!assets.has(file)) {
      assets.set(file, fs.readFileSync(path.join(__dirname, 'fonts', file)).toString('base64'));
    }
    return { file, weight, base64: assets.get(file) };
  });
}

module.exports = function attachRtlEs(contents, getPort) {
  if (attached.has(contents)) return;
  attached.add(contents);
  let documentId = 0;
  let styleDocument = -1;
  let lastSettings = '';
  let queue = Promise.resolve();

  function update() {
    const currentDocument = documentId;
    queue = queue.then(async () => {
      if (contents.isDestroyed() || currentDocument !== documentId) return;
      const port = getPort();
      if (!Number.isInteger(port) || port < 1 || port > 65535) return;
      const origin = `https://127.0.0.1:${port}`;
      if (new URL(contents.getURL() || 'about:blank').origin !== origin) return;
      const settings = readSettings();
      const serialized = JSON.stringify(settings);
      if (styleDocument !== currentDocument) {
        await contents.insertCSS(css, { cssOrigin: 'user' });
        if (currentDocument !== documentId || contents.isDestroyed()) return;
        styleDocument = currentDocument;
        lastSettings = '';
      }
      if (serialized === lastSettings) return;
      const faces = JSON.stringify(getFontFaces(settings.font));
      await contents.executeJavaScriptInIsolatedWorld(panelWorld, [{
        code: `if (location.origin === ${JSON.stringify(origin)}) {
          ${renderer}
          rtlEsApply(${serialized}, ${faces});
        }`,
      }]);
      lastSettings = serialized;
    }).catch(error => console.warn('[RTL ES] Chat styling:', error.message));
  }

  contents.on('dom-ready', () => {
    documentId += 1;
    update();
  });
  fs.watchFile(settingsFile, { persistent: false, interval: 1000 }, update);
  contents.once('destroyed', () => fs.unwatchFile(settingsFile, update));
};
