import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { appendToArchive } from '../server/asar.mjs';
import { createCodexInstaller } from '../harnesses/codex/codex.mjs';
import { getHarness } from '../server/install.mjs';

const archive = entries => appendToArchive({ header: { files: {} }, data: Buffer.alloc(0) },
  Object.entries(entries).map(([name, text]) => [name, Buffer.from(text)]));
const app = (name = 'openai-codex-electron') => archive({
  'package.json': JSON.stringify({ name, version: '42.1.12345' }),
});
const chat = '{"data-thread-find-target":"conversation","data-markdown-text-style":"assistant-message","data-user-message-bubble":true}';
const composer = '{"data-codex-composer-root":"","className":"max-w-(--thread-body-max-width)"}';
const view = (messages = chat, input = composer) => archive({
  'webview/assets/new-name.js': 'const base="app://-";',
  'webview/assets/async/changed.js': 'const msg=' + messages,
  'webview/assets/different.mjs': 'const composer=' + input,
  'webview/assets/stale.css': chat + composer,
});

async function fixture(t, version = '42.1.12345.0') {
  const root = await mkdtemp(path.join(tmpdir(), 'codex-compat-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const pkg = path.join(root, 'OpenAI.Codex_' + version + '_x64__2p2nqsd0c76g0');
  const dir = path.join(pkg, 'app');
  const resources = path.join(dir, 'resources');
  const writeApp = content => writeFile(path.join(resources, 'app.asar'), content);
  const writeView = content => writeFile(path.join(resources, 'webview.asar'), content);
  await mkdir(resources, { recursive: true });
  await writeFile(path.join(pkg, 'AppxManifest.xml'),
    '<Identity Name="OpenAI.Codex"/><Application Id="App" Executable="app/ChatGPT.exe"/>');
  await writeFile(path.join(dir, 'ChatGPT.exe'), '');
  await writeApp(app());
  return { installer: createCodexInstaller(dir, getHarness('codex')), writeApp, writeView };
}

test('a later Store build uses its renderer structure for status and check', async t => {
  const { installer, writeView } = await fixture(t);
  await writeView(view());
  const results = await Promise.all([installer.status(), installer.validate()]);
  for (const result of results) {
    assert.equal(result.version, '42.1.12345.0');
    assert.equal(result.displaySupported, true);
    assert.deepEqual(result.displayMissing, []);
  }
});

test('a known version with different markup loses only display launch', async t => {
  const { installer, writeView } = await fixture(t, getHarness('codex').testedVersion);
  await writeView(view());
  assert.equal((await installer.status()).displaySupported, true);
  await writeView(view(chat.replace('conversation', 'review'), '{}'));
  const status = await installer.status();
  assert.equal(status.state, 'native');
  assert.equal(status.displaySupported, false);
  assert.deepEqual(status.displayMissing, ['thread', 'composer', 'width']);
  await assert.rejects(installer.launchDisplay(), error =>
    error.launchLog.includes('missing=thread,composer,width') && !error.launchLog.includes('attempt 1'));
});

test('missing or damaged renderer fails closed and recovers after the update', async t => {
  const { installer, writeView, writeApp } = await fixture(t);
  assert.equal((await installer.status()).displayReason, 'archive');
  const damaged = view();
  damaged[damaged.indexOf('app://-')] ^= 1;
  await writeView(damaged);
  assert.equal((await installer.status()).displayReason, 'archive');
  await writeView(view());
  assert.equal((await installer.status()).displaySupported, true);
  await writeApp(app('other-product'));
  assert.equal((await installer.status()).displayReason, 'package');
});
