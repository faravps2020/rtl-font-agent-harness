@echo off
setlocal DisableDelayedExpansion
set "DSH_RTL_INSTALLER=%~f0"
set "DSH_RTL_ACTION=%~1"
powershell.exe -NoLogo -NoProfile -Command "$ErrorActionPreference='Stop'; try { $exe=$env:DSH_RTL_EXE; if (!$exe) { $relative='Programs\DeepSeek Harness\DeepSeek Harness.exe'; $exe=Join-Path $env:LOCALAPPDATA $relative; if (!(Test-Path -LiteralPath $exe -PathType Leaf)) { $exe=Join-Path ([Environment]::GetFolderPath('UserProfile')) ('AppData\Local\'+$relative) } }; $exe=(Get-Item -LiteralPath $exe -ErrorAction Stop).FullName; if ($env:DSH_RTL_ACTION -ne 'check' -and (Get-Process -Name 'DeepSeek Harness' -ErrorAction SilentlyContinue)) { throw 'Quit DeepSeek Harness from its system tray menu first.' }; $src=[IO.File]::ReadAllText($env:DSH_RTL_INSTALLER); $mark=[regex]::Match($src,'(?m)^:: DSH_RTL_SCRIPT\r?$'); if (!$mark.Success) { throw 'The installer payload is missing.' }; $tmp=Join-Path ([IO.Path]::GetTempPath()) ('dsh-rtl-'+[guid]::NewGuid()+'.cjs'); try { [IO.File]::WriteAllText($tmp,$src.Substring($mark.Index+$mark.Length)); $env:ELECTRON_RUN_AS_NODE='1'; & $exe $tmp $exe | Out-Host; exit $LASTEXITCODE } finally { Remove-Item -LiteralPath $tmp -ErrorAction SilentlyContinue } } catch { [Console]::Error.WriteLine('RTL ES V2: '+$_.Exception.Message); exit 1 }"
set "DSH_RTL_EXIT=%errorlevel%"
if "%~1"=="" pause
exit /b %DSH_RTL_EXIT%
:: DSH_RTL_SCRIPT

'use strict';

const fs = require('node:original-fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash, randomUUID } = require('node:crypto');

const preloadPath = 'lib/preload-app.cjs';
const frontendPath = 'dsh/node_modules/@deepseek-ai/dsh-web-frontend/dist/';
const htmlPath = frontendPath + 'index.html';
const scriptName = 'assets/dsh-rtl-es-v2-1.js';
const styleName = 'assets/dsh-rtl-es-v2-1.css';
const patchMarker = /^ *<!-- RTL ES V2\.1 original SHA-256: ([a-f0-9]{64}) -->\r?$/m;
const legacyMarker = /^\/\/ RTL ES V2 original SHA-256: ([a-f0-9]{64})\r?$/m;

function installDirection(markdownClass) {
  const area = '[data-conversation-content]';
  const markdown = area + ' .' + markdownClass;
  const editor = '[data-input-scroll] :is([data-lexical-editor], textarea)';
  const editorBlocks = '[data-input-scroll] [data-lexical-editor] > p';
  const target = [
    area + ' [data-message-bubble]',
    markdown,
    markdown + ' :is(p, h1, h2, h3, h4, h5, h6, ul, ol, li, blockquote, table, th, td, dt, dd, figcaption)',
    editor,
    editorBlocks,
  ].join(', ');
  const skip = 'pre, code, kbd, samp, [data-code-block-content], [data-code-block-banner], .katex, .mermaid, math, svg, button, script, style';
  const arabic = /\p{Script_Extensions=Arabic}/u;
  const letter = /\p{Letter}/u;
  const attribute = 'data-dsh-rtl-es-direction';
  const pending = new Set();
  let frame = 0;

  function direction(text) {
    for (const character of text) {
      if (arabic.test(character) && letter.test(character)) return 'rtl';
    }
    return 'ltr';
  }

  function mark(node) {
    if (node.closest(skip)) return;
    let next = 'ltr';
    if (node.matches('textarea')) {
      next = node.value.trim() ? direction(node.value) : 'rtl';
    } else {
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      let hasText = false;
      for (let text = walker.nextNode(); text; text = walker.nextNode()) {
        if (text.parentElement.closest(skip)) continue;
        hasText ||= !!text.data.trim();
        if (direction(text.data) === 'rtl') {
          next = 'rtl';
          break;
        }
      }
      if (!hasText && node.matches(editor + ', ' + editorBlocks)) next = 'rtl';
    }
    if (node.getAttribute(attribute) !== next) node.setAttribute(attribute, next);
  }

  function queue(node) {
    if (!(node instanceof Element)) return;
    pending.add(node);
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const changed = new Set();
      for (const root of pending) {
        if (!root.isConnected) continue;
        for (let owner = root.closest(target); owner; owner = owner.parentElement?.closest(target)) {
          changed.add(owner);
        }
        root.querySelectorAll(target).forEach(element => changed.add(element));
      }
      pending.clear();
      changed.forEach(mark);
    });
  }

  new MutationObserver(changes => {
    for (const change of changes) {
      if (change.type === 'characterData') {
        queue(change.target.parentElement);
      } else {
        if (change.target.closest(target)) queue(change.target);
        for (const node of change.addedNodes) queue(node);
      }
    }
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
  document.addEventListener('input', event => queue(event.target.closest?.(editor)), true);
  queue(document.body);
}

const chatScope = ':is([data-conversation-content], [data-input-scroll]) ';
const stylesheet = [
  chatScope + '[data-dsh-rtl-es-direction="rtl"] { direction: rtl !important; text-align: right !important; }',
  chatScope + '[data-dsh-rtl-es-direction="ltr"] { direction: ltr !important; text-align: left !important; }',
  ':is(ul, ol)[data-dsh-rtl-es-direction="rtl"] { padding-inline-start: 1.5em !important; padding-inline-end: 0 !important; }',
  'blockquote[data-dsh-rtl-es-direction="rtl"] { border-inline-end: 0 !important; border-inline-start: 2px solid var(--dsw-alias-label-caption, #888) !important; padding-inline-end: 0 !important; padding-inline-start: 14px !important; }',
  '[data-conversation-content] :is(pre, code, kbd, samp, [data-code-block-content], [data-code-block-banner], .katex, .mermaid) { direction: ltr !important; unicode-bidi: isolate; }',
  '[data-conversation-content] :is(pre, [data-code-block-content], [data-code-block-banner]) { text-align: left !important; }',
].join('\n');

function requireCondition(value, message) {
  if (!value) throw new Error(message);
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function readArchive(file) {
  const bytes = fs.readFileSync(file);
  requireCondition(bytes.length >= 16 && bytes.readUInt32LE(0) === 4, 'Unrecognized ASAR header.');
  const headerSize = bytes.readUInt32LE(4);
  const jsonSize = bytes.readUInt32LE(12);
  const bodyStart = 8 + headerSize;
  requireCondition(bodyStart <= bytes.length && headerSize >= 8 &&
    bytes.readUInt32LE(8) === headerSize - 4 && jsonSize <= headerSize - 8, 'Invalid ASAR header.');
  const header = JSON.parse(bytes.toString('utf8', 16, 16 + jsonSize));
  return { bytes, header, body: bytes.subarray(bodyStart) };
}

function findEntry(header, name) {
  let entry = header;
  for (const part of name.split('/')) entry = entry?.files?.[part];
  return entry;
}

function readEntry(archive, name) {
  const entry = findEntry(archive.header, name);
  requireCondition(entry && !entry.unpacked && !entry.link && /^\d+$/.test(entry.offset),
    'Unsupported archive entry: ' + name);
  const start = Number(entry.offset);
  requireCondition(Number.isSafeInteger(start) && Number.isSafeInteger(entry.size) &&
    entry.size >= 0 && start + entry.size <= archive.body.length, 'Invalid archive entry: ' + name);
  return archive.body.subarray(start, start + entry.size);
}

function checkCompatibility(exe, archive, html) {
  const binary = fs.readFileSync(exe);
  const sentinel = Buffer.from('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX');
  const found = binary.indexOf(sentinel);
  const fuse = found + sentinel.length;
  requireCondition(found >= 0 && binary.indexOf(sentinel, fuse) === -1 && binary[fuse] === 1 &&
    binary[fuse + 1] >= 5 && binary[fuse + 2 + 4] === 48,
    'This Electron build has unknown or enabled embedded ASAR integrity. The application was not changed.');

  const manifest = JSON.parse(readEntry(archive, 'package.json').toString());
  const main = readEntry(archive, String(manifest.main).replace(/^\.\//, '')).toString();
  requireCondition(manifest.name === '@deepseek-ai/dsh-desktop' && html.includes('</head>') &&
    main.includes('url.pathname.startsWith("/assets/")') && main.includes('"dsh-web-frontend", "dist"'),
    'This version uses a different Desktop frontend.');
  requireCondition(!html.includes('dsh-rtl-patch-v1'), 'Restore the original archive using the V1 restore BAT first.');

  const moduleBase = 'dsh/node_modules/@deepseek-ai/';
  const chat = readEntry(archive, moduleBase + 'dsh-client-ui-chat/lib/client.js');
  const conversation = readEntry(archive, moduleBase + 'dsh-client-ui-conversation/lib/client.js');
  let markdownClass;
  for (const link of html.matchAll(/href="\.\/(assets\/[^"/]+\.css)"/g)) {
    const css = readEntry(archive, frontendPath + link[1]).toString();
    const foundClass = /\.(_markdown_[\w-]+_\d+)\{[^{}]*font:var\(--dsw-font-markdown-base\)/.exec(css);
    if (foundClass) {
      markdownClass = foundClass[1];
      break;
    }
  }
  requireCondition(markdownClass && chat.includes('data-message-bubble') &&
    conversation.includes('data-conversation-content') && conversation.includes('data-input-scroll') &&
    conversation.includes('data-lexical-editor'), 'This version changed the chat layout. The application was not changed.');
  return markdownClass;
}

function patchedArchive(archive, originalHash, html, markdownClass) {
  const insertion = '\n    <!-- RTL ES V2.1 original SHA-256: ' + originalHash + ' -->\n' +
    '    <link rel="stylesheet" href="./' + styleName + '">\n' +
    '    <script defer src="./' + scriptName + '"></script>\n  ';
  const javascript = '(' + installDirection.toString() + ')(' + JSON.stringify(markdownClass) + ');\n';
  new vm.Script(javascript, { filename: scriptName });
  const edits = [
    [htmlPath, Buffer.from(html.replace('</head>', insertion + '</head>'))],
    [frontendPath + styleName, Buffer.from(stylesheet)],
    [frontendPath + scriptName, Buffer.from(javascript)],
  ];

  let offset = archive.body.length;
  for (const [name, bytes] of edits) {
    const slash = name.lastIndexOf('/');
    const directory = findEntry(archive.header, name.slice(0, slash));
    const filename = name.slice(slash + 1);
    requireCondition(name === htmlPath || !Object.hasOwn(directory.files, filename), 'Unexpected existing asset: ' + name);
    const digest = sha256(bytes);
    directory.files[filename] = {
      size: bytes.length, offset: String(offset),
      integrity: { algorithm: 'SHA256', hash: digest, blockSize: 4194304, blocks: [digest] },
    };
    offset += bytes.length;
  }

  const index = Buffer.from(JSON.stringify(archive.header));
  const prefix = Buffer.alloc(16 + Math.ceil(index.length / 4) * 4);
  prefix.writeUInt32LE(4, 0);
  prefix.writeUInt32LE(prefix.length - 8, 4);
  prefix.writeUInt32LE(prefix.length - 12, 8);
  prefix.writeUInt32LE(index.length, 12);
  index.copy(prefix, 16);
  return { parts: [prefix, archive.body, ...edits.map(([, bytes]) => bytes)], edits };
}

function writeArchive(destination, parts) {
  const fd = fs.openSync(destination, 'wx');
  try {
    for (const part of parts) {
      let offset = 0;
      while (offset < part.length) offset += fs.writeSync(fd, part, offset, part.length - offset);
    }
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
}

function assertBackup(backup, expectedHash) {
  requireCondition(fs.existsSync(backup) && sha256(fs.readFileSync(backup)) === expectedHash,
    'The matching original backup is missing or has changed. Expected: ' + backup);
}

function main() {
  const action = (process.env.DSH_RTL_ACTION || 'apply').toLowerCase();
  requireCondition(['apply', 'check', 'remove'].includes(action), 'Use apply, check or remove.');
  const exe = path.resolve(process.argv[2]);
  const file = path.join(path.dirname(exe), 'resources', 'app.asar');
  const lockPath = file + '.rtl-es-v2.lock';
  const staged = file + '.rtl-es-v2-' + randomUUID() + '.tmp';
  let lock;
  let stagedCreated = false;

  try {
    if (action !== 'check') {
      try {
        lock = fs.openSync(lockPath, 'wx');
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        throw new Error('An RTL installer is already running, or a previous run was interrupted: ' + lockPath);
      }
    }

    const archive = readArchive(file);
    const preload = readEntry(archive, preloadPath).toString();
    const html = readEntry(archive, htmlPath).toString();
    const installed = patchMarker.exec(html);
    const legacy = legacyMarker.exec(preload);
    requireCondition(!(installed && legacy) &&
      (!preload.includes('RTL ES V2 original SHA-256:') || legacy) &&
      (!html.includes('RTL ES V2.') || installed), 'The RTL patch marker is damaged or unsupported.');
    const recorded = installed ?? legacy;
    const currentHash = action === 'check' ? null : sha256(archive.bytes);
    const originalHash = recorded ? recorded[1] : currentHash;
    const backup = file + '.rtl-es-v2.' + originalHash + '.bak';
    if (recorded) assertBackup(backup, originalHash);
    if (installed && action !== 'remove') {
      for (const name of [scriptName, styleName]) {
        requireCondition(html.includes('./' + name) &&
          sha256(readEntry(archive, frontendPath + name)) === findEntry(archive.header, frontendPath + name).integrity?.hash,
          'A V2.1 frontend asset failed verification: ' + name);
      }
      console.log('RTL ES V2.1 is installed. The matching original backup is valid.');
      return;
    }

    if (action === 'check') {
      if (legacy) {
        console.log('The old V2 preload patch is installed. Run Apply-DeepSeek-RTL.bat to upgrade it.');
      } else {
        checkCompatibility(exe, archive, html);
        console.log('RTL ES V2.1 is not applied. The current application layout is compatible.');
      }
      process.exitCode = 1;
      return;
    }

    if (action === 'remove') {
      if (!recorded) {
        console.log('The current application has no RTL ES V2 patch to remove.');
        return;
      }
      stagedCreated = true;
      fs.copyFileSync(backup, staged, fs.constants.COPYFILE_EXCL);
      requireCondition(sha256(fs.readFileSync(staged)) === originalHash, 'The staged restore failed verification.');
    } else {
      const base = legacy ? readArchive(backup) : archive;
      const baseHtml = legacy ? readEntry(base, htmlPath).toString() : html;
      const markdownClass = checkCompatibility(exe, base, baseHtml);
      const { parts, edits } = patchedArchive(base, originalHash, baseHtml, markdownClass);
      if (!fs.existsSync(backup)) fs.copyFileSync(file, backup, fs.constants.COPYFILE_EXCL);
      assertBackup(backup, originalHash);
      stagedCreated = true;
      writeArchive(staged, parts);
      const candidate = readArchive(staged);
      for (const [name, bytes] of edits) {
        requireCondition(readEntry(candidate, name).equals(bytes), 'The staged patch failed verification: ' + name);
      }
    }

    requireCondition(sha256(fs.readFileSync(file)) === currentHash,
      'The application changed during this operation. Run the installer again.');
    fs.renameSync(staged, file);
    stagedCreated = false;
    console.log(action === 'apply'
      ? 'RTL ES V2.1 was applied. Open DeepSeek Harness to use it.'
      : 'The original DeepSeek Harness application archive was restored.');
    console.log('Backup: ' + backup);
  } finally {
    if (stagedCreated) fs.rmSync(staged, { force: true });
    if (lock !== undefined) {
      fs.closeSync(lock);
      fs.rmSync(lockPath);
    }
  }
}

try {
  main();
} catch (error) {
  console.error('RTL ES V2: ' + error.message);
  process.exitCode = 1;
}
