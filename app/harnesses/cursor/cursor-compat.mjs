import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const cursorEntry = 'out/main.js';
const workbench = 'out/vs/code/electron-sandbox/workbench/workbench.html';
const transcript = ':is(.composer-messages-container, .virtualized-composer-messages-content-shell)';
const richText = `${transcript} :is(.markdown-root, .aislash-editor-input-readonly, .ui-prompt-input-tiptap-readonly__content)`;
const prose = 'p, h1, h2, h3, h4, h5, h6, ol, ul, li, blockquote, table, th, td';
const user = `${transcript} .composer-human-message-content`;
const editor = ':is(.composer-bar, [data-component="agent-conversation-composer"], .prompt-edit-input) :is([data-lexical-editor], [data-component="prompt-input-editor"][contenteditable], [data-component="prompt-input-editor"] [contenteditable])';
const title = ':is(.composer-sticky-title__text, .composer-tab-label .label-name, .composer-animated-title__text, .auxiliary-bar-chat-title, [data-agent-store-row-label], [data-sidebar-file-drop-agent-id] span:not([aria-hidden], [data-sidebar-row-leading-icon]):not(:has(*)))';
const profile = {
  cursorWorkbench: true,
  settingsInResources: true,
  targets: `${richText} :is(${prose}), ${user}, ${user} p, ${editor}, ${title}`,
  preferRtlTargets: `${user}, ${user} p, ${title}, ${editor}`,
  textButtons: ':is([data-sidebar-row-trigger], [data-sidebar-file-drop-agent-id], .composer-tab-label)',
  attributes: ['class', 'data-component', 'data-lexical-editor', 'data-sidebar-file-drop-agent-id', 'contenteditable'],
};

export async function inspectCursor(appDir, source) {
  const files = await Promise.all([
    workbench, workbench.replace(/\.html$/, '.js'),
    'out/vs/workbench/workbench.desktop.main.css', 'out/vs/workbench/workbench.glass.main.css',
  ].map(file => readFile(path.join(appDir, file), 'utf8').catch(() => '')));
  const [html, loader, ...styles] = files;
  const required = ['.composer-human-message-content', '.markdown-root', '.virtualized-composer-messages-content-shell', '--composer-max-width'];
  if (!source.includes('vscode-file') || !source.includes('vscode-app') ||
      !source.includes('vs/code/electron-sandbox/workbench/workbench') || !html.includes('src="./workbench.js"') ||
      !loader.includes('vs/workbench/workbench.glass.main') ||
      !styles.every(css => required.every(marker => css.includes(marker)))) return { reason: 'cursor-layout' };
  return { source };
}

export function addCursorHook({ source }) {
  return `import { app as rtlEsApp } from 'electron';
import { createRequire as rtlEsRequire } from 'node:module';
try {
  const attach = rtlEsRequire(import.meta.url)('./rtl-es-cursor/electron-hook.cjs');
  const workbench = 'vscode-file://vscode-app' + new URL(${JSON.stringify('./' + workbench.slice('out/'.length))}, import.meta.url).pathname;
  rtlEsApp.on('web-contents-created', (_event, contents) => {
    if (contents.getType() === 'window') attach(contents, () => workbench, '', ${JSON.stringify(profile)});
  });
} catch (error) {
  console.warn('[RTL ES] Cursor chat styling:', error.message);
}
${source}`;
}
