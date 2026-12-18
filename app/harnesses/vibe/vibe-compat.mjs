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

const fuseSentinel = Buffer.from('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX', 'latin1');
const integrityRecord = Buffer.from(String.raw`[{"file":"resources\\app.asar","alg":"SHA256","value":"`);

function uniqueOffset(bytes, marker) {
  const offset = bytes.indexOf(marker);
  return offset >= 0 && bytes.indexOf(marker, offset + 1) < 0 ? offset : -1;
}

export function inspectVibeExecutable(bytes) {
  const sentinel = uniqueOffset(bytes, fuseSentinel);
  const record = uniqueOffset(bytes, integrityRecord);
  if (sentinel < 0 || record < 0) return null;
  const wire = sentinel + fuseSentinel.length;
  const fuseOffset = wire + 2 + 4;
  const integrityFuse = bytes[fuseOffset];
  const hashOffset = record + integrityRecord.length;
  const hashEnd = hashOffset + 64;
  const archiveHash = bytes.toString('latin1', hashOffset, hashEnd);
  if (bytes[wire] !== 1 || bytes[wire + 1] < 6 || (integrityFuse !== 0x30 && integrityFuse !== 0x31) ||
      bytes[fuseOffset + 1] !== 0x31 || !/^[a-f0-9]{64}$/.test(archiveHash) ||
      bytes.toString('latin1', hashEnd, hashEnd + 3) !== '"}]') return null;
  return { archiveHash, hashOffset, fuseOffset, enabled: integrityFuse === 0x31 };
}

export function bindVibeArchive(bytes, { hashOffset }, archiveHash) {
  const patched = Buffer.from(bytes);
  patched.write(archiveHash, hashOffset, 64, 'ascii');
  return patched;
}

// Revision 1 left the original digest in the executable and disabled the integrity fuse.
export function matchesVibePatch(current, original, integrity, archiveHash) {
  if (current.equals(original)) return true;
  if (current.length !== original.length) return false;
  const { fuseOffset, hashOffset } = integrity;
  if (current[fuseOffset] === 0x30) {
    return (
      current.subarray(0, fuseOffset).equals(original.subarray(0, fuseOffset)) &&
      current.subarray(fuseOffset + 1).equals(original.subarray(fuseOffset + 1))
    );
  }
  const hashEnd = hashOffset + 64;
  return current.toString('latin1', hashOffset, hashEnd) === archiveHash &&
    current.subarray(0, hashOffset).equals(original.subarray(0, hashOffset)) &&
    current.subarray(hashEnd).equals(original.subarray(hashEnd));
}
