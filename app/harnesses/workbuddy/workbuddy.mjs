import { existsSync, promises as fs, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { Script } from 'node:vm';
import config from '../../inject/config.cjs';
import { readOptional, writeAtomic } from '../../server/state.mjs';

export const workBuddyVersion = /^\d+\.\d+\.\d+$/;
const runtimeExecutable = 'WorkBuddyAI-app.exe';

export function workBuddyInstallRoot(input) {
  const directory = path.basename(input).toLowerCase() === runtimeExecutable.toLowerCase() ? path.dirname(input) : input;
  const parent = path.dirname(directory);
  return path.basename(parent).toLowerCase() === 'versions' && workBuddyVersion.test(path.basename(directory))
    ? path.dirname(parent) : directory;
}

export function resolveWorkBuddyRuntime(root) {
  const versions = path.join(root, 'versions');
  try {
    const builds = readdirSync(versions, { withFileTypes: true })
      .filter(entry => entry.isDirectory() && workBuddyVersion.test(entry.name))
      .map(entry => entry.name)
      .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
    for (const version of builds) {
      const directory = path.join(versions, version);
      const executable = path.join(directory, runtimeExecutable);
      if (existsSync(path.join(directory, '.versioned-layout-complete.json')) &&
          existsSync(executable) && existsSync(path.join(directory, 'resources', 'app.asar'))) {
        return { directory, executable };
      }
    }
  } catch {
    // Discovery can still report that the installation is missing.
  }
  return null;
}

export function supportsWorkBuddySnippet(archive) {
  const read = name => archive.get(name)?.toString() ?? '';
  const assets = Object.keys(archive.entry('renderer/assets')?.files ?? {});
  const selectors = ['cr-self-bubble', 'cr-input-editor-host', 'cr-message-list__content',
    'cb-markdown-table-wrapper', 'conversation-input-area'];
  for (const name of assets.filter(name => name.endsWith('.css'))) {
    const css = read('renderer/assets/' + name);
    for (let i = selectors.length - 1; i >= 0; i--) {
      if (css.includes('.' + selectors[i])) selectors.splice(i, 1);
    }
    if (!selectors.length) break;
  }
  const profiling = read('main/perf-profiling-state.js');
  return !selectors.length && read('renderer/index.html').includes('id="root"') &&
    read('main/main-bootstrap.js').includes('../renderer/index.html') &&
    profiling.includes('perfProfiling') && profiling.includes('settings.json') &&
    read('main/menu-builder.js').includes('toggleDevTools') &&
    read('main/perf-menu-state-sync.js').includes('perf-state-changed');
}

export async function workBuddySettingsFile(archive, archiveFile) {
  const productEntry = 'cli/product.json';
  const packed = archive.get(productEntry);
  const productBytes = packed ?? (archive.entry(productEntry)?.unpacked
    ? await fs.readFile(path.join(archiveFile + '.unpacked', productEntry)) : null);
  const product = productBytes && JSON.parse(productBytes.toString());
  const profileName = product?.config?.customUserDataDir ?? product?.dataFolderName;
  if (!/^\.workbuddy(?:-[a-z0-9-]+)?$/i.test(profileName ?? '')) {
    throw new Error('The WorkBuddy AI settings path could not be verified.');
  }
  const override = process.env.WORKBUDDY_CONFIG_DIR?.trim().replace(/^(["'])(.*)\1$/, '$2');
  if (override && !path.isAbsolute(override)) throw new Error('The WorkBuddy AI settings path could not be verified.');
  return path.join(override || path.join(homedir(), profileName), 'settings.json');
}

async function readProfile(file) {
  const bytes = await readOptional(file);
  const settings = bytes ? JSON.parse(bytes.toString()) : {};
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
    throw new Error('The WorkBuddy AI settings file must contain a JSON object.');
  }
  return { bytes, settings };
}

export async function workBuddyProfilingEnabled(file) {
  return (await readProfile(file)).settings.perfProfiling === true;
}

export async function setWorkBuddyProfiling(file, enabled) {
  const { bytes, settings } = await readProfile(file);
  if ((settings.perfProfiling === true) === enabled) return;
  if (!bytes) await fs.mkdir(path.dirname(file), { recursive: true });
  const current = await readOptional(file);
  if (bytes ? !current?.equals(bytes) : current) throw new Error('WorkBuddy AI settings changed. Refresh and try again.');
  await writeAtomic(file, JSON.stringify({ ...settings, perfProfiling: enabled }, null, 2) + '\n');
}

export const resetWorkBuddySnippet = 'globalThis[Symbol.for("rtl-es-workbuddy")]?.();';

export async function buildWorkBuddySnippet(settings) {
  const read = name => fs.readFile(new URL(name, import.meta.url), 'utf8');
  const [renderer, workbuddy, css, faces] = await Promise.all([
    read('../../inject/renderer.js'), read('workbuddy-renderer.js'), read('workbuddy-chat.css'),
    Promise.all((config.fonts[settings.font] ?? []).map(async ([file, weight]) => ({
      file, weight, base64: (await fs.readFile(new URL('../../fonts/' + encodeURI(file), import.meta.url))).toString('base64'),
    }))),
  ]);
  const code = `(() => {\n${renderer}\n${workbuddy}\nreturn rtlEsWorkBuddy(${JSON.stringify(settings)}, ${JSON.stringify(faces)}, ${JSON.stringify(css)});\n})();\n`;
  new Script(code, { filename: 'RTL-Font-WorkBuddy.js' });
  return code;
}
