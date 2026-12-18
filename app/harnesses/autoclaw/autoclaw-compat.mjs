import { promises as fs } from 'node:fs';
import path from 'node:path';

export const autoClawEntry = 'dist/zwork-main-bootstrap.cjs';
export const autoClawHookFolder = 'dist/rtl-es-autoclaw-r3';
const rendererDocument = 'zwork.html';
// Identify the startup event and module it loads without relying on bundled identifiers.
const startup = /(?:^|[;\n])\s*(?=[$\w]+\(\s*(["'])main\.load\.begin\1\s*\)\s*;\s*require\(\s*(?:\(\s*0\s*,\s*[$\w]+\.join\s*\)|[$\w]+\.join)\(\s*__dirname\s*,\s*(["'])main\.cjs\2\s*\)\s*\))/g;
const rendererPath = /(["'])renderer\1\s*,\s*(["'])zwork\.html\2/;
const rendererLoad = /\.loadFile\s*\(\s*[$\w]+\s*,\s*\{\s*(?:query\b|["']query["'])\s*[:},]/;
const rendererRoot = /<div\b[^>]*\sid\s*=\s*(["'])root\1/;
const rendererAsset = /<(?:script|link)\b[^>]*?\s(?:src|href)\s*=\s*(["'])\.\/(assets\/[\w.-]+\.js)\1/gi;
const layoutHooks = ['auto-designer-main-title', 'zwork-session-title', 'data-session-id', 'msg-user-text-bubble',
  'zwork-user-text', 'zwork-file-composer', 'input-textarea', 'zwork-conversation-turn', 'markdown-body',
  'zwork-markdown-table-scroll', 'zwork-composer-column', 'chat-messages-virtuoso',
  'chat-virtuoso-scroller', 'zwork-conversation-composer-stack'];

const markdown = ':is(.zwork-conversation-turn, .chat-messages) .markdown-body';
const editor = ':is(.zwork-file-composer textarea.input-textarea, textarea.zwork-user-edit-textarea)';
const userText = '.msg-user-text-bubble .zwork-user-text';
const prose = 'p, h1, h2, h3, h4, h5, h6, ul, ol, li, blockquote, table, th, td';
const titles = ':is(.auto-designer-main-title, .zwork-session-title, [data-session-id] > span.truncate)';
const profile = {
  settingsInResources: true,
  targets: `${markdown} :is(${prose}), ${userText}, ${editor}, ${titles}`,
  attributes: ['class', 'data-session-id'],
};

export async function inspectAutoClaw(appDir, source) {
  const matches = [...source.matchAll(startup)];
  if (matches.length !== 1) return { reason: 'autoclaw-view' };
  const point = matches[0].index + matches[0][0].length;

  const dist = path.join(appDir, 'dist');
  const renderer = path.join(dist, 'renderer');
  const [main, html] = await Promise.all([
    fs.readFile(path.join(dist, 'main.cjs'), 'utf8'),
    fs.readFile(path.join(renderer, rendererDocument), 'utf8'),
  ]);
  if (!rendererRoot.test(html) || !rendererPath.test(main) || !rendererLoad.test(main)) return { reason: 'autoclaw-view' };

  const bundles = new Set([...html.matchAll(rendererAsset)].map(match => match[2]));
  const remaining = new Set(layoutHooks);
  for (const bundle of bundles) {
    const ui = await fs.readFile(path.join(renderer, bundle), 'utf8');
    for (const hook of remaining) if (ui.includes(hook)) remaining.delete(hook);
    if (!remaining.size) return { source, point };
  }
  return { reason: 'autoclaw-layout' };
}

export function addAutoClawHook({ source, point }) {
  const hook = `
try {
  const attachChatStyle = require(${JSON.stringify('./' + path.posix.basename(autoClawHookFolder) + '/electron-hook.cjs')});
  const chatDocument = require('node:url').pathToFileURL(require('node:path').join(__dirname, 'renderer', ${JSON.stringify(rendererDocument)})).href;
  require('electron').app.on('web-contents-created', (_event, contents) => {
    if (contents.getType() === 'window') attachChatStyle(contents, () => chatDocument, '', ${JSON.stringify(profile)});
  });
} catch (error) {
  console.warn('[RTL ES] Unable to initialize AutoClaw chat styling:', error.message);
}
`;
  return source.slice(0, point) + hook + source.slice(point);
}
