import { matchesArchiveBinding } from '../../server/windows-asar-integrity.mjs';

export const vibeEntry = 'out/main/index.js';
export const vibeHookFolder = 'out/main/rtl-es';

const mainBundle = 'out/main/desktop-main.js';
const rendererDocument = 'out/renderer/spa.html';
const appOrigin = 'lechat://app';

const prose = 'p, h1, h2, h3, h4, h5, h6, ul, ol, li, blockquote, table, th, td';
const markdown = '.markdown-container-style';
const part = '[data-message-part-type]';
const message = '[data-message-author-role]';
// User messages are a `.group/user-message` wrapper around the bubble (`.rounded-3xl`), while
// the text sits in a read-only ProseMirror editor (`.rich-text-editor`); if the rich-text
// feature is off the same text is plain markdown inside the bubble.
const bubble = ':is([data-message-author-role="user"] .rounded-3xl, .group\\/user-message .rounded-3xl, [data-testid="vibe-bot-user-message"])';
const composer = ':is([data-composer-editor], [data-composer-editor] .ProseMirror, [data-composer-editor] .ProseMirror p, [data-composer-editor] textarea)';
const profile = {
  origin: appOrigin,
  targets: `:is(${message}, ${markdown}, ${part}, ${bubble}) :is(${prose}), ${markdown}, ${part}, ${bubble}, ${bubble} .rich-text-editor, ${bubble} .ProseMirror, ${composer}`,
  preferRtlTargets: `${bubble}, ${bubble} :is(.rich-text-editor, .ProseMirror, p), ${composer}`,
  attributes: ['data-message-author-role', 'data-message-part-type', 'data-message-status', 'data-composer-editor', 'contenteditable', 'dir', 'class'],
  // Every bundled surface (code, chat, work, bots, ...) is served from lechat://app/<surface>.
  localPathPattern: '^/',
  settingsInResources: true,
};

const layoutMarkers = ['data-message-author-role', 'data-message-part-type', 'data-composer-editor',
  'data-message-id', 'max-w-[50.625rem]', 'markdown-container-style', 'data-chat-shell-root',
  'group/user-message', 'rich-text-editor'];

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

export function inspectVibe(archive) {
  const source = archive.get(vibeEntry)?.toString() ?? '';
  const main = archive.get(mainBundle)?.toString() ?? '';
  const html = archive.get(rendererDocument)?.toString() ?? '';
  if (!/\brequire\(\s*(['"])\.\/desktop-main\.js\1\s*\)/.test(source) ||
      !main.includes(`"${appOrigin}"`) || !main.includes('registerSchemesAsPrivileged') ||
      !main.includes('FILE_PROTOCOL_SCHEME = "lechat"') ||
      !/<div\b[^>]*\bid\s*=\s*(["'])root\1/.test(html)) {
    return { reason: 'vibe-view' };
  }
  if (!hasChatLayout(archive)) return { reason: 'vibe-layout' };
  return { source };
}

export function addVibeHook({ source }) {
  return [
    '"use strict";',
    'const { app: rtlEsApp } = require("electron");',
    'try {',
    '  const attachRtlEs = require("./rtl-es/electron-hook.cjs");',
    '  rtlEsApp.on("web-contents-created", (_event, contents) => {',
    '    attachRtlEs(contents, () => ' +
      JSON.stringify(appOrigin + '/code') + ', "", ' + JSON.stringify(profile) + ');',
    '  });',
    '} catch (error) {',
    '  console.warn("[RTL ES] Unable to initialize Vibe chat styling:", error.message);',
    '}',
    source,
  ].join('\n');
}

// Revision 1 disabled the archive integrity fuse and retained the original digest.
export function matchesVibePatch(current, original, integrity, archiveHash) {
  const { fuseOffset } = integrity;
  if (current[fuseOffset] === 0x30) {
    return current.length === original.length &&
      current.subarray(0, fuseOffset).equals(original.subarray(0, fuseOffset)) &&
      current.subarray(fuseOffset + 1).equals(original.subarray(fuseOffset + 1));
  }
  return matchesArchiveBinding(current, original, integrity, archiveHash);
}
