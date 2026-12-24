import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { addHubHook } from '../harnesses/antigravity/hub-compat.mjs';
import config from '../inject/config.cjs';

const require = createRequire(import.meta.url);
const attachRtlEs = require('../inject/electron-hook.cjs');

test('config.normalize forces layout to original only for antigravity', () => {
  assert.equal(config.normalize({ layout: 'fit', width: 1400 }, 'antigravity').layout, 'original');
  assert.equal(config.normalize({ layout: 'wide', width: 1400 }, 'antigravity').layout, 'original');
  assert.equal(config.normalize({}, 'antigravity').layout, 'original');
  assert.equal(config.normalize({ layout: 'fit' }, 'deepseek').layout, 'fit');
  assert.equal(config.normalize({ layout: 'wide' }, 'deepseek').layout, 'wide');
  assert.equal(config.normalize({}).layout, 'wide');
});

test('addHubHook passes antigravity harness option to electron-hook.cjs', () => {
  const source = 'function createWindow() {\n    const hubContents = getHubWebContents(win);\n}\n';
  const point = source.indexOf('getHubWebContents(win);') + 'getHubWebContents(win);'.length;
  const patched = addHubHook({ source, indent: '    ', contents: 'hubContents', point, protocol: 'http:' });
  assert.ok(patched.includes('require("./rtl-es/electron-hook.cjs")(hubContents, () => require("./languageServer").getLsPort(), "", undefined, "http:", { harness: "antigravity" });'));
});

test('inject/chat.css does not override Antigravity conversation width', async () => {
  const css = await readFile(new URL('../inject/chat.css', import.meta.url), 'utf8');
  assert.ok(!css.includes('--max-conversation-width'));
  assert.ok(!css.includes('data-rtl-es-layout'));
  assert.ok(!css.includes('--rtl-es-width'));
});

test('electron-hook forces layout original at runtime for antigravity and renderer clears width markers', async t => {
  const resources = await mkdtemp(path.join(tmpdir(), 'ag-width-hook-'));
  t.after(() => rm(resources, { recursive: true, force: true }));
  await mkdir(resources, { recursive: true });
  await writeFile(path.join(resources, 'rtl-es-settings.json'), JSON.stringify({
    direction: 'original', font: 'original', fontSize: 15, lineHeight: 1.85, layout: 'fit', width: 1500,
  }));

  const prevResourcesPath = process.resourcesPath;
  process.resourcesPath = resources;
  t.after(() => { process.resourcesPath = prevResourcesPath; });

  const styles = new Map([['--rtl-es-width', '100%']]);
  const attrs = new Map([['data-rtl-es-layout', 'fit']]);
  const html = {
    style: {
      setProperty: (key, value) => styles.set(key, value),
      removeProperty: key => styles.delete(key),
    },
    setAttribute: (key, value) => attrs.set(key, value),
    removeAttribute: key => attrs.delete(key),
  };

  let insertedCss = '';
  let executedScript = '';
  const contents = Object.assign(new EventEmitter(), {
    isDestroyed: () => false,
    getURL: () => 'http://127.0.0.1:4321/',
    insertCSS: async css => { insertedCss = css; },
    executeJavaScriptInIsolatedWorld: async (_world, scripts) => {
      executedScript = scripts[0].code;
      vm.runInNewContext(executedScript, {
        location: { protocol: 'http:', host: '127.0.0.1:4321', pathname: '/' },
        document: { documentElement: html, fonts: { add() {}, delete() {} }, querySelectorAll: () => [] },
        globalThis: {},
      });
    },
  });

  attachRtlEs(contents, () => 4321, '', undefined, 'http:', { harness: 'antigravity' });
  contents.emit('dom-ready');
  await new Promise(resolve => setTimeout(resolve, 100));
  contents.emit('destroyed');

  assert.ok(executedScript.includes('"layout":"original"'));
  assert.ok(!insertedCss.includes('--max-conversation-width'));
  assert.equal(attrs.has('data-rtl-es-layout'), false);
  assert.equal(styles.has('--rtl-es-width'), false);
});
