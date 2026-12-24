import { spawn, spawnSync } from 'node:child_process';
import { constants as fileAccess, promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import { appendToArchive, readArchive, sha256 } from './asar.mjs';
import { windowsAsarIntegrity } from './windows-asar-integrity.mjs';
import { createClaudeInstaller } from '../harnesses/claude/claude.mjs';
import { createCodexInstaller } from '../harnesses/codex/codex.mjs';
import { createT3CodeInstaller } from '../harnesses/t3code/t3code.mjs';
import { createHermesInstaller } from '../harnesses/hermes/hermes.mjs';
import { addHubHook, hubModule, inspectHub } from '../harnesses/antigravity/hub-compat.mjs';
import { addDeepSeekHook, deepSeekLegacyPatch, inspectDeepSeek } from '../harnesses/deepseek/deepseek-compat.mjs';
import { addQwenWorkHook, inspectQwenWork, qwenWorkEntry } from '../harnesses/qwenwork/qwenwork-compat.mjs';
import { addAutoClawHook, autoClawEntry, autoClawHookFolder, inspectAutoClaw } from '../harnesses/autoclaw/autoclaw-compat.mjs';
import { addOpenCodeHook, inspectOpenCode, openCodeEntry } from '../harnesses/opencode/opencode-compat.mjs';
import { addCursorHook, cursorEntry, inspectCursor } from '../harnesses/cursor/cursor-compat.mjs';
import { addKiroHook, inspectKiro, kiroEntry, kiroHookFolder } from '../harnesses/kiro/kiro-compat.mjs';
import { addVibeHook, inspectVibe, matchesVibePatch, vibeEntry, vibeHookFolder } from '../harnesses/vibe/vibe-compat.mjs';
import { accioEntry, accioInstallRoot, addAccioHook, inspectAccio, resolveAccioRuntime } from '../harnesses/accio/accio-compat.mjs';
import { createCraftAnythingInstaller } from '../harnesses/craftanything/craftanything.mjs';
import { geminiVersion, readGeminiBuildVersion, resolveGeminiBuild } from '../harnesses/gemini/gemini.mjs';
import { buildWorkBuddySnippet, resetWorkBuddySnippet, resolveWorkBuddyRuntime, supportsWorkBuddySnippet,
  setWorkBuddyProfiling, workBuddyInstallRoot, workBuddyProfilingEnabled, workBuddySettingsFile,
  workBuddyVersion } from '../harnesses/workbuddy/workbuddy.mjs';
import { getSettings, readOptional, savePreferences, settingsBytes, writeAtomic } from './state.mjs';
import { inspectProcesses } from './windows-processes.mjs';
import config from '../inject/config.cjs';

// Everything the panel ships lives below app/. Files copied into a patched archive keep flat names.
const sourceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const harnesses = Object.freeze({
  t3code: Object.freeze({
    id: 't3code', title: 'T3 Code', executable: 'T3 Code (Beta).exe', folder: 't3code',
    packageName: 't3code', version: /^\d+\.\d+\.\d+/, testedVersion: '0.1.12',
    kind: 'builtin', profile: 'T3 Code (built-in Appearance settings)',
  }),
  hermes: Object.freeze({
    id: 'hermes', title: 'Hermes Agent', executable: 'Hermes Agent.exe', folder: 'Hermes Agent',
    msix: { name: 'NousResearchInc.HermesAgent', publisher: 'sznbd6dv1j3v4', appId: 'HermesBundled' },
    testedVersion: '2026.8478.2506.0', kind: 'plugin', patchRevision: 3, profile: 'Hermes Desktop appearance plugin and DevTools snippet',
  }),
  antigravity: Object.freeze({
    id: 'antigravity', title: 'Antigravity', executable: 'Antigravity.exe', folder: 'antigravity',
    packageName: 'antigravity', main: 'dist/main.js', archiveFolder: 'dist/rtl-es',
    version: /^2\.\d+\.\d+/, testedVersion: '2.43.1', patchRevision: 5,
    kind: 'patch', profile: 'Windows Desktop Hub', target: hubModule, inspect: inspectHub, patch: addHubHook,
  }),
  deepseek: Object.freeze({
    id: 'deepseek', title: 'DeepSeek Harness', executable: 'DeepSeek Harness.exe', folder: 'DeepSeek Harness',
    packageName: '@deepseek-ai/dsh-desktop', main: 'lib/main.js', archiveFolder: 'lib/rtl-es',
    version: /^\d+\.\d+\.\d+/, testedVersion: '0.3.0-rc.2', patchRevision: 5, maxArchiveBytes: 512 * 1024 * 1024, moduleEntry: true,
    kind: 'patch', profile: 'DeepSeek Desktop Chat', target: 'lib/main.js', inspect: inspectDeepSeek, patch: addDeepSeekHook,
  }),
  qwenwork: Object.freeze({
    id: 'qwenwork', title: 'QwenWork', executable: 'QwenWork.exe', folder: 'QwenWork', versionedFolder: true,
    packageName: 'qwen-work', main: qwenWorkEntry, archiveFolder: 'out/main/rtl-es', maxArchiveBytes: 768 * 1024 * 1024,
    version: /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/, testedVersion: '2.1.0', patchRevision: 7, stylesheet: 'harnesses/qwenwork/qwenwork-chat.css',
    kind: 'patch', profile: 'QwenWork Desktop Chat', target: qwenWorkEntry, inspect: inspectQwenWork, patch: addQwenWorkHook,
  }),
  autoclaw: Object.freeze({
    id: 'autoclaw', title: 'AutoClaw', executable: 'AutoClaw2.exe', folder: 'AutoClaw2',
    packageName: 'zwork', main: autoClawEntry, target: autoClawEntry, archiveFolder: autoClawHookFolder, unpacked: true,
    version: /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/, testedVersion: '2.6.1', patchRevision: 3, stylesheet: 'harnesses/autoclaw/autoclaw-chat.css',
    kind: 'patch', profile: 'AutoClaw Desktop Tasks', inspect: inspectAutoClaw, patch: addAutoClawHook,
  }),
  opencode: Object.freeze({
    id: 'opencode', title: 'OpenCode Desktop', executable: 'OpenCode.exe', folder: 'ai.opencode.desktop',
    packageName: '@opencode/desktop', main: openCodeEntry, archiveFolder: 'out/main/rtl-es', maxArchiveBytes: 512 * 1024 * 1024,
    version: /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/, testedVersion: '2.4.5', patchRevision: 1,
    kind: 'patch', profile: 'OpenCode Desktop Chat', target: openCodeEntry, moduleEntry: true,
    inspect: inspectOpenCode, patch: addOpenCodeHook, stylesheet: 'harnesses/opencode/opencode-chat.css',
  }),
  cursor: Object.freeze({
    id: 'cursor', title: 'Cursor', executable: 'Cursor.exe', folder: 'cursor',
    packageName: 'Cursor', main: cursorEntry, target: cursorEntry, archiveFolder: 'out/rtl-es-cursor', unpacked: true, moduleEntry: true,
    version: /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/, testedVersion: '3.32.24', patchRevision: 1,
    kind: 'patch', profile: 'Cursor Agent and IDE chat', inspect: inspectCursor, patch: addCursorHook, stylesheet: 'harnesses/cursor/cursor-chat.css',
  }),
  kiro: Object.freeze({
    id: 'kiro', title: 'Kiro', executable: 'Kiro.exe', folder: 'Kiro',
    packageName: 'Kiro', main: 'out/main.js', target: kiroEntry, archiveFolder: kiroHookFolder, unpacked: true,
    version: /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/, testedVersion: '1.4.178', patchRevision: 1,
    kind: 'patch', profile: 'Kiro built-in chat webviews', inspect: inspectKiro, patch: addKiroHook, stylesheet: 'harnesses/kiro/kiro-chat.css',
    extraAssets: [['kiro-webview.cjs', 'harnesses/kiro/kiro-webview.cjs']],
  }),
  vibe: Object.freeze({
    id: 'vibe', title: 'Vibe', executable: 'Vibe.exe', folder: 'le-chat-desktop',
    packageName: 'le-chat-desktop', main: 'out/main/index.js', target: vibeEntry, archiveFolder: vibeHookFolder,
    version: /^\d+\.\d+\.\d+$/, testedVersion: '1.13.0', patchRevision: 2, maxArchiveBytes: 512 * 1024 * 1024,
    kind: 'patch', profile: 'Mistral Vibe Desktop chat', inspect: inspectVibe, patch: addVibeHook,
    stylesheet: 'harnesses/vibe/vibe-chat.css',
    archiveIntegrity: { ...windowsAsarIntegrity, matchesPatch: matchesVibePatch, reason: 'vibe-fuses' },
  }),
  accio: Object.freeze({
    id: 'accio', title: 'Accio Work', executable: 'Accio.exe', folder: 'Accio',
    packageName: '@phoenix/desktop', main: accioEntry, target: accioEntry, archiveFolder: 'out/main/rtl-es',
    version: /^\d+\.\d+\.\d+$/, testedVersion: '0.42.1', patchRevision: 2, kind: 'patch',
    profile: 'Accio Work desktop conversations', inspect: inspectAccio, patch: addAccioHook,
    resolveInstall: accioInstallRoot, resolveRuntime: resolveAccioRuntime, stylesheet: 'harnesses/accio/accio-chat.css',
    archiveIntegrity: { ...windowsAsarIntegrity, reason: 'accio-integrity' },
  }),
  craftanything: Object.freeze({
    id: 'craftanything', title: 'Craft Anything', executable: 'craft-anything.exe', folder: 'Craft Anything',
    version: /^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/, testedVersion: '0.6.1', registryName: 'Craft Anything',
    diagnosticsOnly: true, kind: 'diagnostics', profile: 'Craft Anything native desktop (egui)',
  }),
  kimi: Object.freeze({
    id: 'kimi', title: 'Kimi Desktop', executable: 'Kimi.exe', folder: 'Kimi',
    packageName: 'kimi-desktop', main: 'out/main/index.js', archiveFolder: 'out/main/rtl-es',
    version: /^\d+\.\d+\.\d+/, testedVersion: '3.2.28', diagnosticsOnly: true, kind: 'diagnostics',
  }),
  gemini: Object.freeze({
    id: 'gemini', title: 'Gemini Desktop', executable: 'Gemini.exe', folder: path.join('Google', 'Gemini'),
    packageName: 'gemini', main: 'src/main.js', version: geminiVersion, testedVersion: '1.24.1',
    resolveInstall: resolveGeminiBuild, readBuildVersion: readGeminiBuildVersion,
    diagnosticsOnly: true, diagnosticReason: 'gemini-renderer', kind: 'diagnostics',
  }),
  workbuddy: Object.freeze({
    id: 'workbuddy', title: 'WorkBuddy AI', executable: 'WorkBuddyAI.exe', folder: 'WorkBuddyAI', registryName: 'WorkBuddy AI',
    packageName: '@genie/workbuddy-desktop', main: 'main/index.js', version: workBuddyVersion, testedVersion: '5.12.5',
    resolveInstall: workBuddyInstallRoot, resolveRuntime: resolveWorkBuddyRuntime,
    kind: 'snippet', patchRevision: 2, profile: 'WorkBuddy AI conversations (DevTools)',
  }),
  claude: Object.freeze({
    id: 'claude', title: 'Claude Desktop', executable: 'Claude.exe', folder: 'Claude',
    msix: { name: 'Claude', publisher: 'pzs8sxrjxfjjc', appId: 'Claude' },
    testedVersion: '18.35363.2.0', patchRevision: 4, kind: 'snippet', profile: 'Claude Desktop Chat, Cowork and Code (DevTools)',
  }),
  codex: Object.freeze({
    id: 'codex', title: 'Codex Desktop', executable: 'ChatGPT.exe', folder: 'Codex',
    msix: { name: 'OpenAI.Codex', publisher: '2p2nqsd0c76g0', appId: 'App' },
    testedVersion: '26.1215.9514.0', kind: 'native', profile: 'Codex Desktop (Appearance theme and chat display)',
  }),
});
const hashFormat = /^[a-f0-9]{64}$/;
const unpackedMarker = /\n\/\* RTL ES (\{[^\r\n]*\}) \*\/\n$/;
const compatibilityMessages = {
  'hub-origin': 'The app’s trusted local Hub origin could not be verified.',
  'hub-window': 'The Antigravity Hub window factory could not be located.',
  'deepseek-view': 'The DeepSeek Desktop chat window could not be verified.',
  'deepseek-layout': 'The DeepSeek chat layout could not be verified.',
  'deepseek-markdown': 'DeepSeek’s conversation typography could not be identified unambiguously.',
  'hub-contents': 'The Antigravity Hub WebContents binding is missing or ambiguous.',
  'qwenwork-view': 'The local QwenWork chat window could not be verified.',
  'qwenwork-layout': 'The QwenWork chat layout could not be verified.',
  'autoclaw-view': 'The local AutoClaw workbench could not be verified.',
  'autoclaw-layout': 'The AutoClaw chat layout could not be verified.',
  'opencode-view': 'The local OpenCode chat window could not be verified.',
  'opencode-layout': 'The OpenCode chat layout could not be verified.',
  'cursor-layout': 'The Cursor Agent and IDE chat layout could not be verified.',
  'kiro-layout': 'The built-in Kiro chat webviews could not be verified.',
  'vibe-view': 'The Vibe desktop window or its local app origin could not be verified.',
  'vibe-layout': 'The Vibe chat layout could not be verified.',
  'vibe-fuses': 'The Vibe executable could not be matched to its app archive or backup.',
  'accio-view': 'The main Accio chat window could not be verified.',
  'accio-layout': 'The Accio conversation or composer layout could not be verified.',
  'accio-integrity': 'The active Accio executable could not be matched to its app archive or backup.',
  'hermes-plugin-api': 'The Hermes Desktop plugin loader could not be verified.',
  'hermes-layout': 'The Hermes Desktop chat layout could not be verified.',
  'hermes-plugin-conflict': 'The Hermes plugin path contains a file this panel does not manage.',
  'kimi-renderer': 'The installed Kimi desktop build has no supported path for renderer styling.',
  'gemini-renderer': 'This Gemini Desktop version has no supported chat appearance interface.',
  'workbuddy-renderer': 'The WorkBuddy AI editor, conversation layout or DevTools menu changed.',
  'archive-protected': 'This executable does not permit replacing the app archive.',
};

export function getHarness(id = 'antigravity') {
  if (!Object.hasOwn(harnesses, id)) throw new Error('Unknown harness.');
  return harnesses[id];
}

export function normalizeInstallPath(input, id = 'antigravity') {
  const { executable, resolveInstall } = getHarness(id);
  if (typeof input !== 'string') throw new Error('Enter an absolute Windows installation path.');
  const value = input.trim().replace(/^"(.*)"$/, '$1');
  if (value.length > 1024 || !/^[a-z]:[\\/]/i.test(value) || /[:"?*<>|\x00-\x1f]/.test(value.slice(2))) {
    throw new Error('Enter an absolute Windows installation path.');
  }
  let directory = path.win32.normalize(value);
  if (path.win32.basename(directory).toLowerCase() === executable.toLowerCase()) directory = path.win32.dirname(directory);
  if (id === 'hermes' && /^NousResearchInc\.HermesAgent_\d+\.\d+\.\d+\.\d+_(?:x64|arm64)__sznbd6dv1j3v4$/i.test(path.win32.basename(directory))) {
    directory = path.win32.join(directory, 'app');
  }
  if (id === 'codex' && path.win32.basename(directory).toLowerCase() === 'resources' &&
      path.win32.basename(path.win32.dirname(directory)).toLowerCase() === 'app') directory = path.win32.dirname(directory);
  const root = path.win32.parse(directory).root;
  if (directory.length > root.length) directory = directory.replace(/[\\/]+$/, '');
  return resolveInstall?.(directory) ?? directory;
}

function verifyPackage(pkg, harness) {
  if (pkg.name !== harness.packageName || String(pkg.main).replace(/^\.\//, '') !== harness.main ||
      !harness.version.test(pkg.version)) {
    throw new Error('This is not a compatible ' + harness.title + ' desktop build.');
  }
}

function verifyPatch(patch, version, harness) {
  if (patch && (!hashFormat.test(patch.originalHash) || patch.appVersion !== version ||
      (patch.harness && patch.harness !== harness.id) ||
      (patch.exeHash !== undefined && !hashFormat.test(patch.exeHash)))) throw new Error('The installed RTL ES patch metadata is invalid.');
}

function parseArchive(bytes, harness, buildVersion) {
  const archive = readArchive(bytes);
  const pkg = JSON.parse(archive.get('package.json')?.toString() || '{}');
  pkg.version ??= buildVersion;
  verifyPackage(pkg, harness);
  const marker = harness.archiveFolder && archive.get(harness.archiveFolder + '/patch.json');
  const patch = marker ? JSON.parse(marker.toString()) :
    harness.id === 'deepseek' ? deepSeekLegacyPatch(archive, pkg.version) : null;
  verifyPatch(patch, pkg.version, harness);
  return { archive, version: pkg.version, patch };
}

export function createInstaller(dir, id = 'antigravity') {
  const harness = getHarness(id);
  const installDir = normalizeInstallPath(dir, id);
  if (id === 'claude') return createClaudeInstaller(installDir, harness);
  if (id === 'codex') return createCodexInstaller(installDir, harness);
  if (id === 't3code') return createT3CodeInstaller(installDir, harness);
  if (id === 'hermes') return createHermesInstaller(installDir, harness);
  if (id === 'craftanything') return createCraftAnythingInstaller(installDir, harness);
  const { patchRevision, archiveIntegrity } = harness;
  const diagnosticReason = harness.diagnosticReason ?? 'kimi-renderer';
  const runtime = harness.resolveRuntime?.(installDir);
  const resources = path.join(runtime?.directory ?? installDir, 'resources');
  const appDir = path.join(resources, 'app');
  const archiveFile = harness.unpacked ? path.join(appDir, harness.target) : path.join(resources, 'app.asar');
  const exeFile = path.join(installDir, harness.executable);
  const runtimeExeFile = runtime?.executable ?? exeFile;
  const activeSettings = path.join(resources, 'rtl-es-settings.json');
  const lockFile = path.join(resources, 'rtl-es.install.lock');
  const metadataFile = harness.archiveFolder + '/patch.json';
  const preferences = () => getSettings(id, id === 'qwenwork' ? undefined : activeSettings);
  const inspect = info => harness.unpacked ? harness.inspect(appDir, info.source) : harness.inspect(info.archive);

  async function readProduct(bytes) {
    if (!harness.unpacked) return parseArchive(bytes, harness, await harness.readBuildVersion?.(installDir));
    const pkg = JSON.parse(await fs.readFile(path.join(appDir, 'package.json'), 'utf8'));
    verifyPackage(pkg, harness);
    const source = bytes.toString();
    const marker = unpackedMarker.exec(source);
    const patch = marker ? JSON.parse(marker[1]) : null;
    verifyPatch(patch, pkg.version, harness);
    return { version: pkg.version, source, patch };
  }

  async function windowsExecutable(filename = exeFile) {
    const file = await fs.open(filename, 'r');
    try {
      const header = Buffer.alloc(64);
      if ((await file.read(header, 0, header.length, 0)).bytesRead !== header.length ||
          header.toString('ascii', 0, 2) !== 'MZ') return false;
      const offset = header.readUInt32LE(60);
      const signature = Buffer.alloc(4);
      await file.read(signature, 0, signature.length, offset);
      return signature.toString('hex') === '50450000';
    } finally {
      await file.close();
    }
  }

  function backupPath({ originalHash, legacy }) {
    if (!hashFormat.test(originalHash)) throw new Error('Invalid backup checksum.');
    return archiveFile + (legacy ? '.rtl-es-v2.' : '.rtl-es-') + originalHash + '.bak';
  }

  async function readBackup(patch) {
    const { originalHash } = patch;
    const file = backupPath(patch);
    const bytes = await readOptional(file);
    if (!bytes) throw new Error('The matching original application file backup is missing.');
    if (sha256(bytes) !== originalHash) throw new Error('The matching original application file backup failed verification.');
    return { file, bytes };
  }

  function exeBackupPath(originalHash) {
    if (!hashFormat.test(originalHash)) throw new Error('Invalid backup checksum.');
    return runtimeExeFile + '.rtl-es-' + originalHash + '.bak';
  }

  async function readExeBackup(patch) {
    const bytes = await readOptional(exeBackupPath(patch.exeHash));
    if (!bytes) throw new Error('The matching original application file backup is missing.');
    if (sha256(bytes) !== patch.exeHash) throw new Error('The matching original application file backup failed verification.');
    return bytes;
  }

  async function readExecutablePair(info, original) {
    const current = await fs.readFile(runtimeExeFile);
    const stock = info.patch?.exeHash ? await readExeBackup(info.patch) : current;
    const integrity = archiveIntegrity.inspect(stock);
    if (!integrity?.enabled || integrity.archiveHash !== original.archive.headerHash() ||
        !archiveIntegrity.matchesPatch(current, stock, integrity, info.archive.headerHash())) {
      throw new Error(compatibilityMessages[archiveIntegrity.reason]);
    }
    return { current, stock, integrity, hash: info.patch?.exeHash ?? sha256(stock) };
  }

  async function buildPatch(original, bytes, exeHash) {
    const plan = await inspect(original);
    if (plan.reason) throw new Error(compatibilityMessages[plan.reason] ?? 'Unsupported chat layout.');
    const patchedSource = harness.patch(plan);
    if (harness.moduleEntry) {
      const syntax = spawnSync(process.execPath, ['--input-type=module', '--check'], {
        input: patchedSource, windowsHide: true, timeout: 10000, stdio: ['pipe', 'ignore', 'ignore'],
      });
      if (syntax.status !== 0) throw new Error(`The patched ${harness.title} entry failed the JavaScript syntax check.`, { cause: syntax.error });
    } else new Script(patchedSource, { filename: harness.target });
    // [name inside the patched archive, source file below app/]. The archive layout is flat on purpose:
    // electron-hook.cjs and config.cjs resolve their siblings relative to __dirname.
    const stylesheet = harness.stylesheet ?? (id === 'deepseek' ? 'harnesses/deepseek/deepseek-chat.css' : 'inject/chat.css');
    const additions = [
      ['config.cjs', 'inject/config.cjs'], ['font-catalog.json', 'inject/font-catalog.json'],
      ['electron-hook.cjs', 'inject/electron-hook.cjs'], ['renderer.js', 'inject/renderer.js'], ['chat.css', stylesheet],
      ...(harness.extraAssets ?? []),
      ...config.catalog.flatMap(font => [
        ...font.faces.map(([file]) => 'fonts/' + file),
        ...(font.license ? ['fonts/' + font.license] : []),
      ]).map(file => [file, file]),
    ];
    const patch = { appVersion: original.version, originalHash: sha256(bytes), revision: patchRevision, harness: id,
      ...(exeHash ? { exeHash } : {}) };
    const files = new Map(harness.unpacked ? [] : [
      [harness.target, Buffer.from(patchedSource)],
      [metadataFile, Buffer.from(JSON.stringify(patch))],
    ]);
    for (const [name, source] of additions) {
      const content = await fs.readFile(path.join(sourceRoot, source));
      if (/\.c?js$/.test(name)) new Script(content.toString(), { filename: name });
      files.set(harness.archiveFolder + '/' + name, content);
    }
    if (harness.unpacked) {
      const next = Buffer.from(patchedSource + '\n/* RTL ES ' + JSON.stringify(patch) + ' */\n');
      const verified = await readProduct(next);
      if (verified.patch?.originalHash !== patch.originalHash) throw new Error('Generated patch metadata failed verification.');
      return { bytes: next, files };
    }
    const patched = appendToArchive(original.archive, files);
    const { archive } = parseArchive(patched, harness);
    for (const [name, content] of files) {
      if (!archive.get(name)?.equals(content)) throw new Error(`Generated patch failed verification: ${name}`);
    }
    return { bytes: patched, archive };
  }

  async function installAssets(files) {
    for (const [name, content] of files) {
      const file = path.join(appDir, name);
      await fs.mkdir(path.dirname(file), { recursive: true });
      const existing = await readOptional(file);
      if (!existing?.equals(content)) await writeAtomic(file, content);
    }
  }

  async function embeddingDisabled() {
    const signature = Buffer.from('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX');
    const file = await fs.open(runtimeExeFile, 'r');
    try {
      const chunk = Buffer.alloc(4 * 1024 * 1024 + 48);
      let position = 0;
      let overlap = 0;
      while (true) {
        const { bytesRead } = await file.read(chunk, overlap, chunk.length - overlap, position);
        if (!bytesRead) return false;
        const data = chunk.subarray(0, overlap + bytesRead);
        const index = data.indexOf(signature);
        const start = index + signature.length;
        // Fuse version 1, option index 4: EnableEmbeddedAsarIntegrityValidation.
        if (index >= 0 && start + 7 <= data.length && data[start] === 1 && data[start + 1] >= 5) {
          return data[start + 6] === 0x30;
        }
        overlap = Math.min(48, data.length);
        data.copy(chunk, 0, data.length - overlap);
        position += bytesRead;
      }
    } finally {
      await file.close();
    }
  }

  async function processes(action) {
    if (runtimeExeFile === exeFile) return inspectProcesses(exeFile, action);
    const [launcher, active] = await Promise.all([exeFile, runtimeExeFile].map(file => inspectProcesses(file, action)));
    return { matched: launcher.matched + active.matched, unknown: Math.max(launcher.unknown, active.unknown),
      acted: launcher.acted + active.acted };
  }

  async function appRunning() {
    const state = await processes();
    return state.matched > 0 || state.unknown > 0;
  }

  async function fingerprint() {
    if (runtime && harness.resolveRuntime(installDir)?.executable !== runtimeExeFile) return null;
    const paths = [...new Set([exeFile, runtimeExeFile, archiveFile])];
    const files = await Promise.all(paths.map(file => fs.stat(file)));
    return files.every(file => file.isFile()) ? [runtimeExeFile, ...files.map(file =>
      `${file.dev}:${file.ino}:${file.size}:${file.mtimeMs}:${file.ctimeMs}`)].join('/') : null;
  }

  async function close(force = false) {
    const current = await status();
    if (!current.productVerified) throw new Error('Select a verified harness installation.');
    const result = await processes(force ? 'force' : 'close');
    await new Promise(resolve => setTimeout(resolve, 600));
    return { ...await processes(), acted: result.acted };
  }

  async function withLock(action) {
    if (runtime && harness.resolveRuntime(installDir)?.executable !== runtimeExeFile) {
      throw new Error('The harness changed on disk. Refresh the panel before trying again.');
    }
    let handle;
    try {
      await fs.access(resources, fileAccess.W_OK);
      handle = await fs.open(lockFile, 'wx', 0o600);
    } catch (error) {
      if (error.code === 'EEXIST') throw new Error('Another RTL ES install or restore is in progress.');
      if (error.code === 'EACCES' || error.code === 'EPERM') {
        throw new Error('Write access to the application resources folder is required.', { cause: error });
      }
      throw error;
    }
    try {
      return await action();
    } finally {
      await handle.close();
      await fs.rm(lockFile, { force: true });
    }
  }

  async function replaceArchive(current, next) {
    if (await appRunning()) throw new Error('Close the harness completely before installing or restoring.');
    if (!(await fs.readFile(archiveFile)).equals(current)) {
      throw new Error('The harness changed on disk. Refresh the panel before trying again.');
    }
    await writeAtomic(archiveFile, next);
  }

  async function replaceExecutable(current, next) {
    if (await appRunning()) throw new Error('Close the harness completely before installing or restoring.');
    if (!(await fs.readFile(runtimeExeFile)).equals(current)) {
      throw new Error('The harness changed on disk. Refresh the panel before trying again.');
    }
    await writeAtomic(runtimeExeFile, next);
  }

  async function rollbackAfterError(error, replace, next, previous) {
    try {
      await replace(next, previous);
    } catch (rollbackError) {
      throw new Error(`${error.message} Rollback failed: ${rollbackError.message}`, { cause: error });
    }
    throw error;
  }

  async function status({ inspectExe = false } = {}) {
    const common = { id, installDir, exeFile, archiveFile, testedVersion: harness.testedVersion, revision: patchRevision };
    try {
      const [exe, archiveStat] = await Promise.all([
        fs.stat(exeFile).catch(error => { if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null; throw error; }),
        fs.stat(archiveFile).catch(error => { if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null; throw error; }),
      ]);
      if (!exe?.isFile() || !archiveStat?.isFile() || !await windowsExecutable()) return { ...common, state: 'missing' };
      if (runtime && !await windowsExecutable(runtimeExeFile)) return { ...common, state: 'missing' };
      if (archiveStat.size < 16 || archiveStat.size > (harness.maxArchiveBytes ?? 256 * 1024 * 1024)) {
        return { ...common, state: 'unsupported', detail: 'The app archive has an unsupported size.' };
      }
      const info = await readProduct(await fs.readFile(archiveFile));
      if (id === 'workbuddy') {
        const compatible = supportsWorkBuddySnippet(info.archive);
        const profiling = compatible ? await workBuddySettingsFile(info.archive, archiveFile)
          .then(workBuddyProfilingEnabled).catch(() => null) : null;
        return { ...common, version: info.version, productVerified: true, delivery: 'snippet',
          state: compatible ? 'snippet' : 'unsupported', profiling,
          ...(compatible ? {} : { reason: 'workbuddy-renderer', detail: compatibilityMessages['workbuddy-renderer'] }) };
      }
      if (harness.diagnosticsOnly) {
        const reason = inspectExe && !await embeddingDisabled() ? 'archive-protected' : diagnosticReason;
        return { ...common, version: info.version, productVerified: true, state: 'unsupported',
          delivery: 'diagnostics', reason, detail: compatibilityMessages[reason] };
      }
      let reason = info.patch ? undefined : (await inspect(info)).reason;
      let executableMatches = true;
      if (archiveIntegrity && !reason && (inspectExe || info.patch)) {
        const integrity = archiveIntegrity.inspect(await fs.readFile(runtimeExeFile));
        executableMatches = Boolean(integrity?.enabled && integrity.archiveHash === info.archive.headerHash());
        if (!info.patch && !executableMatches) reason = archiveIntegrity.reason;
      } else if (!archiveIntegrity && !info.patch && !reason && inspectExe && !harness.unpacked && !await embeddingDisabled()) {
        reason = 'archive-protected';
      }
      const backupVerified = info.patch ? Boolean(await readBackup(info.patch).catch(() => null) &&
        (!archiveIntegrity || !info.patch.exeHash || await readExeBackup(info.patch).catch(() => null))) : false;
      return {
        ...common,
        version: info.version,
        productVerified: true,
        state: info.patch ? 'installed' : reason ? 'unsupported' : 'ready',
        reason,
        detail: compatibilityMessages[reason],
        backup: info.patch ? backupPath(info.patch) : null,
        backupVerified,
        installedRevision: info.patch?.revision ?? null,
        needsUpgrade: Boolean(info.patch && (info.patch.revision < patchRevision || !executableMatches)),
      };
    } catch (error) {
      return { ...common, state: 'unsupported', detail: error.message };
    }
  }

  async function saveSettings(input) {
    const { settings } = await savePreferences(id, input);
    const current = await status();
    const installed = current.state === 'installed' && !current.needsUpgrade;
    if (installed && id !== 'qwenwork') await withLock(async () => {
      await writeAtomic(activeSettings, await settingsBytes(settings));
    });
    return { settings, installed };
  }

  async function install({ expectedFingerprint } = {}) {
    return withLock(async () => {
      if (await appRunning()) throw new Error('Close the harness completely before installing or restoring.');
      if (archiveIntegrity && !expectedFingerprint) {
        expectedFingerprint = await fingerprint();
        if (!expectedFingerprint) throw new Error('The harness changed on disk. Refresh the panel before trying again.');
      }
      if (expectedFingerprint && await fingerprint() !== expectedFingerprint) {
        throw new Error('The harness changed on disk. Refresh the panel before trying again.');
      }
      const verified = await status();
      if (!verified.productVerified) throw new Error('This location is not a verified desktop harness installation.');
      const current = await fs.readFile(archiveFile);
      if (!harness.unpacked && !archiveIntegrity && !await embeddingDisabled()) {
        throw new Error(compatibilityMessages['archive-protected']);
      }
      const info = await readProduct(current);
      const base = info.patch ? (await readBackup(info.patch)).bytes : current;
      const original = info.patch ? await readProduct(base) : info;
      if (original.patch) throw new Error('The backup is not an original harness file.');
      const executable = archiveIntegrity ? await readExecutablePair(info, original) : null;
      const patched = await buildPatch(original, base, executable?.hash);
      if (expectedFingerprint && await fingerprint() !== expectedFingerprint) {
        throw new Error('The harness changed on disk. Refresh the panel before trying again.');
      }
      const hash = sha256(base);
      const backup = backupPath({ originalHash: hash });
      const existing = await readOptional(backup);
      if (!existing) await writeAtomic(backup, base);
      await readBackup({ originalHash: hash });
      if (executable && !info.patch?.exeHash) {
        const exeBackup = exeBackupPath(executable.hash);
        if (!await readOptional(exeBackup)) await writeAtomic(exeBackup, executable.stock);
        await readExeBackup({ exeHash: executable.hash });
      }
      if (id !== 'qwenwork') await writeAtomic(activeSettings, await settingsBytes(await preferences()));
      if (patched.files) await installAssets(patched.files);
      if (expectedFingerprint && await fingerprint() !== expectedFingerprint) {
        throw new Error('The harness changed on disk. Refresh the panel before trying again.');
      }
      const archiveChanged = !current.equals(patched.bytes);
      const nextExecutable = executable && archiveIntegrity.bind(executable.stock, executable.integrity, patched.archive.headerHash());
      const executableChanged = Boolean(nextExecutable && !executable.current.equals(nextExecutable));
      // Write the archive marker first so a retry can find both backups if installation is interrupted.
      if (archiveChanged) await replaceArchive(current, patched.bytes);
      if (executableChanged) {
        try {
          await replaceExecutable(executable.current, nextExecutable);
        } catch (error) {
          if (archiveChanged) await rollbackAfterError(error, replaceArchive, patched.bytes, current);
          throw error;
        }
      }
      return { status: await status(), changed: archiveChanged || executableChanged };
    });
  }

  async function restore() {
    return withLock(async () => {
      const current = await fs.readFile(archiveFile);
      const info = await readProduct(current);
      if (!info.patch) return { status: await status(), changed: false };
      const backup = await readBackup(info.patch);
      const executable = archiveIntegrity && info.patch.exeHash ? await readExecutablePair(info, await readProduct(backup.bytes)) : null;
      const executableChanged = Boolean(executable && !executable.current.equals(executable.stock));
      if (executableChanged) await replaceExecutable(executable.current, executable.stock);
      try {
        await replaceArchive(current, backup.bytes);
      } catch (error) {
        if (executableChanged) await rollbackAfterError(error, replaceExecutable, executable.stock, executable.current);
        throw error;
      }
      return { status: await status(), changed: true };
    });
  }

  async function launch() {
    const current = await status();
    if (!current.productVerified) throw new Error('This location is not a verified desktop harness installation.');
    const child = spawn(exeFile, [], { cwd: installDir, detached: true, stdio: 'ignore' });
    await new Promise((resolve, reject) => {
      child.once('spawn', resolve);
      child.once('error', reject);
    });
    child.unref();
  }

  async function validate() {
    const bytes = await fs.readFile(archiveFile);
    const installed = await readProduct(bytes);
    const base = installed.patch ? (await readBackup(installed.patch)).bytes : bytes;
    const original = await readProduct(base);
    const executable = archiveIntegrity ? await readExecutablePair(installed, original) : null;
    if (!archiveIntegrity && !harness.unpacked && !await embeddingDisabled()) throw new Error(compatibilityMessages['archive-protected']);
    const patched = await buildPatch(original, base, executable?.hash);
    return { version: original.version, originalBytes: base.length, patchedBytes: patched.bytes.length, profile: harness.profile };
  }

  if (id === 'workbuddy') {
    async function verifiedSnippet() {
      const current = await status();
      if (current.state !== 'snippet') throw new Error(current.detail ?? 'Select a verified WorkBuddy AI installation.');
      return current;
    }
    async function setDevTools(enabled) {
      await verifiedSnippet();
      const info = await readProduct(await fs.readFile(archiveFile));
      if (!supportsWorkBuddySnippet(info.archive)) throw new Error(compatibilityMessages['workbuddy-renderer']);
      const file = await workBuddySettingsFile(info.archive, archiveFile);
      const running = await Promise.all([exeFile, runtimeExeFile].map(filename => inspectProcesses(filename)));
      if (running.some(({ matched, unknown }) => matched || unknown)) {
        throw new Error('Exit WorkBuddy AI completely before changing its DevTools setting.');
      }
      await setWorkBuddyProfiling(file, enabled);
      return { enabled: await workBuddyProfilingEnabled(file) };
    }
    async function snippet(input, reset) {
      await verifiedSnippet();
      if (reset) return { code: resetWorkBuddySnippet };
      const { settings } = await savePreferences(id, input);
      return { settings, code: await buildWorkBuddySnippet(settings) };
    }
    async function validateSnippet() {
      const current = await verifiedSnippet();
      const code = await buildWorkBuddySnippet(await getSettings(id));
      return { version: current.version, revision: current.revision, profile: harness.profile, snippetBytes: Buffer.byteLength(code) };
    }
    const managedInDevTools = () => { throw new Error('Use the WorkBuddy AI DevTools controls in the panel.'); };
    return { status, launch, setDevTools, snippet, preferences: () => getSettings(id),
      saveSettings: input => savePreferences(id, input), validate: validateSnippet,
      install: managedInDevTools, restore: managedInDevTools, close: managedInDevTools };
  }
  if (harness.diagnosticsOnly) {
    const unavailable = async () => { throw new Error(compatibilityMessages[diagnosticReason]); };
    const checkDiagnostics = async () => {
      const info = await status({ inspectExe: true });
      throw new Error(info.detail ?? compatibilityMessages[diagnosticReason]);
    };
    return { status, launch, processes, preferences, install: unavailable, restore: unavailable,
      close: unavailable, saveSettings: unavailable, validate: checkDiagnostics };
  }
  return { status, install, restore, launch, close, processes, preferences, saveSettings, validate, fingerprint };
}
