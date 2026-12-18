// Verifies that documentation, i18n files and project layout are consistent with the code.
// Usage: node app/tools/verify-docs.mjs      (exit code 1 when something mandatory is missing)
// Rules being enforced are described in docs/CONTRIBUTING-AGENTS.md.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { harnesses } from '../server/install.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = relative => readFileSync(path.join(root, relative), 'utf8');
const errors = [];
const warnings = [];
const fail = message => errors.push(message);
const warn = message => warnings.push(message);

// 1. Project root stays clean. README.md, README.fa.md, .gitignore and .gitattributes are the public repository files.
// ScreenShot/ is a local-only working folder (git-ignored); the published copies live in docs/screenshots/.
// .git and .workbuddy-ai are tool folders that exist only in a working copy.
const allowedRoot = new Set(['Start-RTL-Panel.cmd', 'Help.txt', 'app', 'docs', 'archive', 'Agent Harness Dir',
  'README.md', 'README.fa.md', '.gitignore', '.gitattributes', 'ScreenShot', '.workbuddy-ai', '.git']);
for (const entry of readdirSync(root)) if (!allowedRoot.has(entry)) fail(`Root must stay clean: unexpected "${entry}" (allowed: ${[...allowedRoot].join(', ')}).`);

// 2. Every harness has a page with the mandatory sections and a version-matrix row for its current revision.
// The Claude page is not named claude.md: Claude Code auto-loads files called CLAUDE.md as instructions (Windows is case-insensitive).
const pageName = { claude: 'claude-desktop' };
const sections = ['Identity', 'Version matrix', 'How it works today', 'Legacy and history', 'If a new version breaks it', 'Known limits and open items'];
const log = existsSync(path.join(root, 'docs/AGENT-LOG.md')) ? read('docs/AGENT-LOG.md') : '';
if (!log) fail('docs/AGENT-LOG.md is missing.');

for (const harness of Object.values(harnesses)) {
  const file = `docs/harnesses/${pageName[harness.id] ?? harness.id}.md`;
  if (!existsSync(path.join(root, file))) { fail(`${file} is missing.`); continue; }
  const text = read(file);
  for (const section of sections) if (!new RegExp(`^## ${section}\\s*$`, 'm').test(text)) fail(`${file}: missing section "## ${section}".`);

  const start = text.search(/^## Version matrix\s*$/m);
  const body = start < 0 ? '' : text.slice(start).split('\n').slice(1);
  const lines = [];
  for (const line of body) { if (/^## /.test(line)) break; if (line.trim().startsWith('|')) lines.push(line); }
  const rows = lines.map(line => line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim()));
  const header = rows[0]?.map(cell => cell.toLowerCase()) ?? [];
  const column = name => header.findIndex(cell => cell.startsWith(name));
  const [version, rev, agent] = [column('app version'), column('rev'), column('agent')];
  if (version < 0 || rev < 0 || agent < 0) { fail(`${file}: Version matrix needs columns "App version", "Rev" and "Agent".`); continue; }
  const data = rows.slice(2);
  if (!data.length) fail(`${file}: Version matrix has no rows.`);
  for (const row of data) if (!row[agent] || /^(-|\?|tbd)$/i.test(row[agent])) fail(`${file}: a Version matrix row has no Agent (${row[version]}).`);
  if (harness.patchRevision) {
    if (!data.some(row => row[rev]?.toLowerCase() === `r${harness.patchRevision}` && row[agent])) {
      fail(`${file}: no Version matrix row for the current patchRevision r${harness.patchRevision} (set in app/server/install.mjs).`);
    }
    if (!new RegExp(`${harness.id}[^\\n]{0,24}r${harness.patchRevision}\\b`, 'i').test(log)) {
      warn(`docs/AGENT-LOG.md never mentions "${harness.id} r${harness.patchRevision}".`);
    }
  } else if (!data.some(row => row[version]?.includes(harness.testedVersion))) {
    fail(`${file}: no Version matrix row whose App version contains testedVersion ${harness.testedVersion}.`);
  }
  if (!text.includes(harness.testedVersion)) warn(`${file}: does not mention testedVersion ${harness.testedVersion}.`);
}
if (!existsSync(path.join(root, 'docs/harnesses/README.md'))) fail('docs/harnesses/README.md is missing.');

// 3. Relative links in the Markdown docs resolve.
function markdownFiles(dir) {
  return readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory() ? markdownFiles(path.join(dir, entry.name)) : entry.name.endsWith('.md') ? [path.join(dir, entry.name)] : []);
}
for (const file of ['docs', 'archive/legacy'].flatMap(markdownFiles)) {
  const text = read(file).replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
  for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    const clean = decodeURI(target.split('#')[0]);
    if (clean && !existsSync(path.join(root, path.dirname(file), clean))) fail(`${file}: broken link "${target}".`);
  }
}

// 4. Panel strings: every key used exists in en.json; other languages are complete or warned about.
const english = JSON.parse(read('app/panel/i18n/en.json'));
const html = read('app/panel/index.html');
const script = read('app/panel/panel.js');
const used = new Set();
for (const match of html.matchAll(/data-i18n(?:-rich)?="([^"]+)"/g)) used.add(match[1]);
for (const match of html.matchAll(/data-i18n-attr="([^"]+)"/g)) for (const pair of match[1].split(';')) used.add(pair.split(':')[1]);
// Keys ending in "." are the static prefix of a dynamic key ('font.' + id); those are expanded explicitly below.
for (const match of script.matchAll(/\bt\('([\w.-]+)'/g)) if (!match[1].endsWith('.')) used.add(match[1]);
for (const match of script.matchAll(/'(err\.[\w]+|compat\.[\w-]+)'/g)) used.add(match[1]);
for (const font of JSON.parse(read('app/inject/font-catalog.json'))) used.add(`font.${font.id}`);
for (const mode of ['system', 'light', 'dark', 'reading']) used.add(`theme.${mode}`);
for (const source of ['appx', 'override', 'remembered', 'running', 'registry', 'shortcut', 'path', 'standard', 'manual', 'verified']) used.add(`source.${source}`);
for (const reason of readFileSync(path.join(root, 'app/server/install.mjs'), 'utf8').matchAll(/^  '([\w-]+)': '/gm)) used.add(`compat.${reason[1]}`);
for (const id of Object.keys(harnesses)) used.add(`harness.${id}.desc`);
for (const kind of new Set(Object.values(harnesses).map(item => item.kind))) used.add(`kind.${kind}`);
for (const state of ['snippet', 'native', 'pending', 'ready', 'installed', 'missing', 'choose', 'unsupported', 'offline']) {
  used.add(`state.${state}.label`); used.add(`state.${state}.detail`);
}
for (const key of used) if (!(key in english)) fail(`i18n: key "${key}" is used by the panel but missing in en.json.`);
const languages = JSON.parse(read('app/panel/i18n/languages.json'));
for (const language of languages) {
  const file = `app/panel/i18n/${language.code}.json`;
  if (!existsSync(path.join(root, file))) { fail(`i18n: ${file} is registered in languages.json but missing.`); continue; }
  if (language.code === 'en') continue;
  const dictionary = JSON.parse(read(file));
  const missing = Object.keys(english).filter(key => !(key in dictionary));
  if (missing.length) warn(`i18n: ${language.code}.json is missing ${missing.length} key(s) (falls back to English): ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ', …' : ''}`);
  for (const key of Object.keys(dictionary)) if (!(key in english)) warn(`i18n: ${language.code}.json has unknown key "${key}".`);
}

// 5. Fonts: every catalog face and licence exists, every font file on disk is known, nothing proprietary ships by accident.
const catalog = JSON.parse(read('app/inject/font-catalog.json'));
const known = new Set();
for (const font of catalog) {
  for (const [face] of font.faces) {
    known.add(face);
    if (!existsSync(path.join(root, 'app/fonts', face))) fail(`fonts: catalog font "${font.id}" points at app/fonts/${face}, which does not exist.`);
    if (!/\.(ttf|otf)$/i.test(face)) warn(`fonts: "${face}" is not a TTF/OTF file; the installer only installs .ttf and .otf.`);
  }
  if (font.license && !existsSync(path.join(root, 'app/fonts', font.license))) fail(`fonts: licence file app/fonts/${font.license} is missing (the OFL requires shipping it with the font).`);
}
function fontFiles(dir, base = '') {
  return readdirSync(path.join(root, dir, base), { withFileTypes: true }).flatMap(entry => {
    const relative = base ? base + '/' + entry.name : entry.name;
    return entry.isDirectory() ? fontFiles(dir, relative) : /\.(ttf|otf)$/i.test(entry.name) ? [relative] : [];
  });
}
for (const relative of fontFiles('app/fonts')) {
  if (relative.startsWith('iranyekan/')) continue;
  if (!known.has(relative)) warn(`fonts: app/fonts/${relative} is installed on users' machines but is not in font-catalog.json (the panel cannot offer it).`);
}
if (existsSync(path.join(root, 'app/fonts/iranyekan'))) {
  warn('fonts: app/fonts/iranyekan contains IRANYekan files. They are proprietary: install them on your own machine, but remove the folder before publishing or zipping the project.');
}
if (existsSync(path.join(root, 'app/fonts/.installed-fonts.json'))) {
  warn('fonts: app/fonts/.installed-fonts.json is a per-machine fingerprint. Remove it before publishing or zipping the project.');
}

for (const message of warnings) console.warn('warning: ' + message);
for (const message of errors) console.error('ERROR: ' + message);
console.log(errors.length ? `\nverify-docs: ${errors.length} error(s), ${warnings.length} warning(s).` : `verify-docs: OK (${warnings.length} warning(s)).`);
process.exitCode = errors.length ? 1 : 0;
