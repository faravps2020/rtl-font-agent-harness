import { readFile } from 'node:fs/promises';
import path from 'node:path';

const extension = 'extensions/kiro.kiro-agent';
export const kiroEntry = `${extension}/dist/extension.js`;
export const kiroHookFolder = `${extension}/dist/rtl-es-kiro`;
const webviews = ['kiro-ui-agent-chat', 'kiro-ui-session-details'];
const template = /getHtmlForWebview\((\w+),\w+=\{\}\)\{let (\w+)=\(0,[\w$]+\.randomBytes\)\(16\)\.toString\("base64"\),\{module:\w+,scriptPath:(\w+),stylePath:\w+,assetsUri:\w+\}=this\.resolveAssetPaths\(\1\);return`([^`]*?)\$\{this\.getHotReloadScript\(\2\)\}/g;

const prose = 'p, h1, h2, h3, h4, h5, h6, ul, ol, li, blockquote, table, td, th';
const markdown = ':is(.kiro-chat-message-markdown, .agent-message-markdown, .kiro-streaming-text, .user-message-text)';
const editor = '.chat-input-content[contenteditable]';
const user = ':is(.user-message-text, [data-role="user"] > .kiro-chat-message-body)';
const title = ':is(.kiro-session-surface-bar-text, .empty-session-title, .session-manager-session-label)';
const questions = ':is(.kiro-user-input-question, .kiro-user-input-option-title, .kiro-user-input-option-description, .kiro-user-input-suboption-description)';
const profile = {
  targets: `${markdown}, ${markdown} :is(${prose}), ${user}, ${editor}, ${editor} p, ${title}, ${questions}`,
  preferRtlTargets: `${user}, ${user} p, ${editor}, ${editor} p, ${title}, ${questions}`,
  textButtons: questions,
  attributes: ['class', 'data-role', 'contenteditable', 'aria-hidden'],
};

export async function inspectKiro(appDir, source) {
  const matches = [...source.matchAll(template)];
  const [manifest, ...styles] = await Promise.all([
    `${extension}/package.json`, ...webviews.map(view => `${extension}/packages/${view}/dist/style.css`),
  ].map(file => readFile(path.join(appDir, file), 'utf8').catch(() => '')));
  const pkg = JSON.parse(manifest || '{}');
  const anchors = ['.session-view-container', '.chat-input-content', '.kiro-chat-message-markdown', '.user-message-text'];
  if (pkg.name !== 'kiroAgent' || pkg.main?.replace(/^\.\//, '') !== 'dist/extension.js' ||
      !source.includes("'unsafe-inline'") || !source.includes('this.disposables') ||
      matches.length !== 1 || !matches[0][4].includes('this.getCsp') ||
      !webviews.every(view => source.includes(view)) || !styles.every(css => anchors.every(anchor => css.includes(anchor)))) {
    return { reason: 'kiro-layout' };
  }
  const [match, webview, nonce, script] = matches[0];
  return { source, point: matches[0].index + match.length, webview, nonce, script };
}

export function addKiroHook({ source, point, webview, nonce, script }) {
  const insert = '${(() => { try { return require("./rtl-es-kiro/kiro-webview.cjs").render(this, ' +
    [webview, nonce, script, JSON.stringify(profile)].join(', ') + '); } catch (error) {' +
    ' console.warn("[RTL ES] Kiro chat styling:", error.message); return ""; } })()}';
  return source.slice(0, point) + insert + source.slice(point);
}
