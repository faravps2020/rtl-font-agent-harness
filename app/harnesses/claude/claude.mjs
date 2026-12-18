import { promises as fs } from 'node:fs';
import { Script } from 'node:vm';
import { readArchive } from '../../server/asar.mjs';
import { getSettings, savePreferences } from '../../server/state.mjs';
import { msixDesktop } from '../../server/msix.mjs';
import config from '../../inject/config.cjs';

const asset = name => new URL(name, import.meta.url);
const readAsset = name => fs.readFile(asset(name), 'utf8');
const injectAsset = name => fs.readFile(new URL('../../inject/' + name, import.meta.url), 'utf8');
const resetSource = 'globalThis[Symbol.for("rtl-es-claude")]?.();';

export function createClaudeInstaller(installDir, harness) {
  const { status, verified, launch, archiveFile } = msixDesktop(installDir, harness, 'snippet');
  const preferences = () => getSettings(harness.id);

  async function snippet(input, reset) {
    await verified();
    if (reset) return { code: resetSource };
    const { settings } = await savePreferences(harness.id, input);
    return { settings, code: await buildClaudeSnippet(settings) };
  }

  async function validate() {
    const info = await verified();
    const archive = readArchive(await fs.readFile(archiveFile));
    const pkg = JSON.parse(archive.get('package.json')?.toString() || '{}');
    if (pkg.name !== '@ant/desktop' || !/^\d+\.\d+\.\d+/.test(pkg.version)) throw new Error('Unrecognized Claude Desktop archive.');
    const code = await buildClaudeSnippet(await preferences());
    return { version: info.version, electronAppVersion: pkg.version, revision: info.revision, profile: harness.profile, snippetBytes: Buffer.byteLength(code) };
  }

  const managedInDevTools = () => { throw new Error('Use the Claude Desktop snippet controls in the panel.'); };
  return { status, preferences, snippet, launch, validate, saveSettings: input => savePreferences(harness.id, input),
    install: managedInDevTools, restore: managedInDevTools, close: managedInDevTools };
}

async function buildClaudeSnippet(settings) {
  const faces = await Promise.all(
    (config.fonts[settings.font] ?? []).map(async ([file, weight]) => ({
      file, weight, base64: (await fs.readFile(new URL('../../fonts/' + encodeURI(file), import.meta.url))).toString('base64'),
    })),
  );
  const [renderer, claude, css] = await Promise.all([
    injectAsset('renderer.js'), readAsset('claude-renderer.js'), readAsset('claude-chat.css'),
  ]);
  const code = `(() => {\n${renderer}\n${claude}\nreturn rtlEsClaude(${JSON.stringify(settings)}, ${JSON.stringify(faces)}, ${JSON.stringify(css)});\n})();\n`;
  new Script(code, { filename: 'RTL-Font-Claude.js' });
  return code;
}
