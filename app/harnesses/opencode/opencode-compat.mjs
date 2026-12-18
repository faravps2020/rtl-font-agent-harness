export const openCodeEntry = 'out/main/index.js';

const rendererDocument = 'out/renderer/index.html';
const rendererUrl = 'oc://renderer/index.html';
const loadRenderer = /\.loadURL\(\s*`oc:\/\/\$\{([\w$]+)\}\/\$\{[\w$]+\}`\s*\)/;
const markdown = '[data-slot="session-chat-panel"] [data-component="markdown"]';
const prose = 'p, h1, h2, h3, h4, h5, h6, ul, ol, li, blockquote, table, th, td';
const title = ':is([data-slot="tab-title"], [data-slot="session-title-child"], [data-slot="navigation-row-title"], [data-slot="home-session-title"])';
const question = '[data-component="session-question-dock"] :is([data-slot="question-header-title"], [data-slot="question-text"], [data-slot="option-label"], [data-slot="option-description"], [data-slot="question-custom-input"])';
const profile = {
  targets: `${markdown}, ${markdown} :is(${prose}), [data-slot="user-message-text"], [data-component="composer-editor"], ${title}, ${question}`,
  preferRtlTargets: `${title}, ${question}`,
  textButtons: '[data-slot="session-title-child"]',
  attributes: ['data-slot', 'data-component', 'contenteditable', 'aria-hidden'],
  // The main renderer is loaded at /index.html, then uses history navigation.
  localPathPattern: /^\/(?:index\.html|new-session|settings|automations|server\/[^/]+\/session\/[^/]+)?$/.source,
  settingsInResources: true,
};

const layoutMarkers = ['session-chat-panel', 'session-turn-assistant-content', 'user-message-text', 'composer-editor',
  'markdown-table', '--container-session', 'var(--container-session)'];

function hasChatLayout(archive) {
  const pending = new Set(layoutMarkers);
  const folder = 'out/renderer/assets';
  for (const name of Object.keys(archive.entry(folder)?.files ?? {})) {
    if (!/^[\w.-]+\.(?:js|mjs|css)$/.test(name)) continue;
    const source = archive.get(folder + '/' + name)?.toString();
    if (!source) continue;
    for (const marker of pending) if (source.includes(marker)) pending.delete(marker);
    if (!pending.size) return true;
  }
  return false;
}

export function inspectOpenCode(archive) {
  const source = archive.get(openCodeEntry)?.toString() ?? '';
  const html = archive.get(rendererDocument)?.toString() ?? '';
  const receiver = loadRenderer.exec(source)?.[1];
  const host = receiver && new RegExp('(?:^|\\b|[,;])' + receiver.replaceAll('$', '\\$') + '\\s*=\\s*([`"\'])renderer\\1');
  if (!host?.test(source) || !/registerSchemesAsPrivileged\(/.test(source) ||
      !/scheme\s*:\s*([`"'])oc\1/.test(source) || !source.includes('index.html') ||
      !/<div\b[^>]*\sid\s*=\s*(["'])root\1/.test(html)) {
    return { reason: 'opencode-view' };
  }
  if (!hasChatLayout(archive)) return { reason: 'opencode-layout' };
  return { source };
}

export function addOpenCodeHook({ source }) {
  return [
    'import { app as rtlEsApp } from "electron";',
    'import { createRequire as rtlEsCreateRequire } from "node:module";',
    'try {',
    '  const attach = rtlEsCreateRequire(import.meta.url)("./rtl-es/electron-hook.cjs");',
    '  rtlEsApp.on("web-contents-created", (_event, contents) => {',
    '    if (contents.getType() === "window") attach(contents, () => ' + JSON.stringify(rendererUrl) + ', "", ' + JSON.stringify(profile) + ');',
    '  });',
    '} catch (error) {',
    '  console.warn("[RTL ES] Unable to initialize OpenCode chat styling:", error.message);',
    '}',
    source,
  ].join('\n');
}
