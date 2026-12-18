'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { defaults, fonts, normalize } = require('./config.cjs');

const settingsFile = path.resolve(__dirname, '../../../../../rtl-es-settings.json');
const extensionRoot = path.resolve(__dirname, '../..');
const source = fs.readFileSync(path.join(__dirname, 'renderer.js'), 'utf8');
const stylesheet = fs.readFileSync(path.join(__dirname, 'chat.css'), 'utf8');
const subscribers = new WeakMap();
const cachedFonts = new Map();

function trustedChat(scriptUrl) {
  try {
    const url = new URL(scriptUrl);
    if (url.protocol !== 'https:' || url.host !== 'file+.vscode-resource.vscode-cdn.net' || url.username || url.password) return false;
    const local = decodeURIComponent(url.pathname).replace(/^\/(?=[a-z]:\/)/i, '');
    const relative = path.relative(extensionRoot, local).split(path.sep).join('/');
    return /^packages\/(?:kiro-ui-agent-chat\/dist\/(?:session-view|session-manager|standalone)|kiro-ui-session-details\/dist\/(?:session-details|session-surface))\/main\.js$/.test(relative);
  } catch {
    return false;
  }
}

function currentAppearance() {
  let input = {};
  try { input = JSON.parse(fs.readFileSync(settingsFile, 'utf8')) ?? {}; } catch {}
  const settings = normalize(input);
  if (settings.font === 'iranyekan') {
    const faces = Array.isArray(input.privateFaces) ? input.privateFaces : [];
    const fontFaces = faces.filter(face => /^iranyekan-[a-f0-9]{64}$/.test(face?.file) && /^\d{3}$/.test(face.weight) &&
      typeof face.base64 === 'string' && face.base64.length <= 400000).slice(0, 8);
    return { settings, fontFaces };
  }
  const fontFaces = (fonts[settings.font] ?? []).map(([file, weight]) => {
    if (!cachedFonts.has(file)) cachedFonts.set(file, fs.readFileSync(path.join(__dirname, 'fonts', file)).toString('base64'));
    return { file, weight, base64: cachedFonts.get(file) };
  });
  return { settings, fontFaces };
}

function subscribe(owner, webview, nonce) {
  const active = subscribers.get(webview);
  if (active) {
    active.nonce = nonce;
    return;
  }
  const subscriber = { nonce };
  function update() {
    try {
      Promise.resolve(webview.postMessage({ type: 'rtl-es-appearance', nonce: subscriber.nonce, ...currentAppearance() })).catch(() => {});
    } catch {}
  }
  subscribers.set(webview, subscriber);
  owner.disposables.push({ dispose() {
    fs.unwatchFile(settingsFile, update);
    subscribers.delete(webview);
  } });
  fs.watchFile(settingsFile, { persistent: false, interval: 1000 }, update);
}

exports.render = (owner, webview, nonce, scriptUrl, profile) => {
  if (!trustedChat(scriptUrl) || !/^[\w+/=]+$/.test(nonce)) return '';
  const safeJSON = value => JSON.stringify(value).replaceAll('<', '\\u003c');
  const appearance = currentAppearance();
  subscribe(owner, webview, nonce);
  const css = stylesheet.replaceAll('__RTL_TEXT_TARGETS__', () => profile.targets);
  return `<style>${css}</style><script nonce="${nonce}">
(() => {
${source}
  const profile = ${safeJSON(profile)};
  const apply = ({ settings, fontFaces }) => rtlEsApply(settings, fontFaces, '', profile);
  apply(${safeJSON(appearance)});
  window.addEventListener('message', event => {
    if (event.source === window.parent && event.data?.type === 'rtl-es-appearance' && event.data.nonce === ${safeJSON(nonce)}) apply(event.data);
  });
})();
</script>`;
};
