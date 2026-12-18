import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const qwenWorkEntry = 'out/main/index.js';
const rendererDocument = 'out/renderer/index.html';
const appBranch = /(?:^|[;{\r\n])\s*(?=module\s*\.\s*exports\s*=\s*require\s*\(\s*(["'])\.\/entry-app(?:\.js)?\1\s*\)\s*(?:;|}|$))/g;
const documentFactory = /\bfunction\s+([\w$]+)\s*\(\s*\)\s*\{\s*return\s+[\w$.]+\.join\s*\(\s*__dirname\s*,\s*(["'])\.\.\/renderer\/index\.html\2\s*\)\s*;?\s*\}/g;
const documentLoad = /\.loadFile\s*\(\s*([\w$]+)\s*\(\s*\)\s*[,)]/g;
const qwenBuildFolder = /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/;

export async function qwenWorkCurrentInstall(installDir) {
  if (typeof installDir !== 'string' || !qwenBuildFolder.test(path.basename(installDir))) return;
  const parent = path.dirname(installDir);
  try {
    const updater = await readFile(path.join(parent, 'updater.cfg'), 'utf8');
    const { currentVersion } = JSON.parse(updater.replace(/^\uFEFF/, ''));
    if (typeof currentVersion === 'string' && qwenBuildFolder.test(currentVersion)) {
      return path.join(parent, currentVersion);
    }
  } catch {
    // The installation can still be selected through the other discovery sources.
  }
}

const prose = 'p, h1, h2, h3, h4, h5, h6, ul, ol, li, blockquote, table, th, td, [data-slot="markdown-paragraph"]';
const markdown = ':is([data-assistant-message-id], [data-slot="message-body"]) :is([data-slot="markdown"], [data-slot="message-rich-text"])';
const userText = ':is([data-conversation-user-text], [data-slot="session-user-query"] [data-slot="session-user-text"], .qw-im-own-message-colors [data-slot="message-content"])';
const editor = ':is([data-voice-input-target="chat-input"][contenteditable="true"], [data-slot="composer-editor"]:is(textarea, [contenteditable="true"], [contenteditable="plaintext-only"]))';
const question = '[data-slot="session-question"]';
const option = `${question} [data-slot="session-question-option"]`;
const optionLabel = `${option} [data-slot="session-question-option-label"]`;
const questionText = [
  `${question} [data-slot="session-question-panel"] legend`,
  `${question} > div > div > span.truncate:first-child`,
  `[data-slot="session-interaction-dock-panel"]:has(${question}) > header :is(h3, [data-slot="session-interaction-dock-header"] > div > span.truncate:first-child)`,
  optionLabel,
  `${optionLabel} + span`,
  `${question} :is(input[data-slot="session-question-custom"], [data-slot="session-question-free-text"] input)`,
  '[data-slot="session-question-record"] :is(p, dt, dd)',
].join(', ');
const profile = {
  targets: `${markdown}, ${markdown} :is(${prose}), ${userText}, ${userText} :is(${prose}), ${editor}, ${editor} :is(p, li, ul, ol, blockquote), ${questionText}`,
  textButtons: option,
  preferRtlTargets: questionText,
  attributes: ['class', 'data-assistant-message-id', 'data-slot', 'data-conversation-user-text', 'data-voice-input-target', 'contenteditable'],
};

const quote = "[\"'`]";
const property = (key, value) => new RegExp(quote + key + quote + '\\s*:\\s*' + quote + value + quote);
const slot = value => property('data-slot', value);
const layoutMarkers = [/data-assistant-message-id/, /data-conversation-user-text/, /data-chat-container/,
  property('data-voice-input-target', 'chat-input'), slot('message-body'), /qw-im-own-message-colors/,
  slot('message-content'), slot('session-user-query'), slot('session-user-text'), slot('composer-editor'), slot('markdown')];

function hasChatLayout(archive) {
  // Chat code can move between JS bundles while its DOM contract stays the same.
  const pending = new Set(layoutMarkers);
  for (const name of Object.keys(archive.entry('out/renderer/assets')?.files ?? {})) {
    if (!/^[\w.-]+\.(?:js|mjs|cjs)$/.test(name)) continue;
    const bundle = archive.get('out/renderer/assets/' + name)?.toString();
    if (!bundle) continue;
    for (const marker of pending) if (marker.test(bundle)) pending.delete(marker);
    if (!pending.size) return true;
  }
  return false;
}

export function inspectQwenWork(archive) {
  const source = archive.get(qwenWorkEntry)?.toString() ?? '';
  const main = archive.get('out/main/main.js')?.toString() ?? '';
  const html = archive.get(rendererDocument)?.toString() ?? '';
  const branches = [...source.matchAll(appBranch)];
  const loaders = new Set([...main.matchAll(documentLoad)].map(match => match[1]));
  const loadsChat = [...main.matchAll(documentFactory)].some(match => loaders.has(match[1]));
  if (branches.length !== 1 || !archive.entry('out/main/entry-app.js') ||
      !loadsChat || !/<div\b[^>]*\sid\s*=\s*(["'])root\1/.test(html)) return { reason: 'qwenwork-view' };
  if (!hasChatLayout(archive)) return { reason: 'qwenwork-layout' };
  return { source, point: branches[0].index + branches[0][0].length };
}

export function addQwenWorkHook({ source, point }) {
  const setup = [
    '  try {',
    '    const attachChatStyle = require("./rtl-es/electron-hook.cjs");',
    '    const chatDocument = require("node:url").pathToFileURL(require("node:path").join(__dirname, "../renderer/index.html")).href;',
    '    require("electron").app.on("web-contents-created", (_event, contents) => {',
    '      if (contents.getType() === "window") attachChatStyle(contents, () => chatDocument, "", ' + JSON.stringify(profile) + ');',
    '    });',
    '  } catch (error) {',
    '    console.warn("[RTL ES] Unable to initialize QwenWork chat styling:", error.message);',
    '  }',
    '',
  ].join('\n');
  return source.slice(0, point) + setup + source.slice(point);
}
