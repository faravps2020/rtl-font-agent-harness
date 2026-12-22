import { spawn } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const chatUrls = new Map([
  ['kimi', 'https://www.kimi.com/'],
  ['gemini', 'https://gemini.google.com/app'],
]);

async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return null;
  }
}

async function hasRtlAiStudio(profileDir, host) {
  const [preferences, secure] = await Promise.all(['Preferences', 'Secure Preferences']
    .map(file => readJson(path.join(profileDir, file))));
  const extensions = { ...preferences?.extensions?.settings, ...secure?.extensions?.settings };
  for (const extension of Object.values(extensions)) {
    if (!extension || typeof extension.path !== 'string' || extension.state === 0 || extension.disable_reasons?.length ||
        (typeof extension.disable_reasons === 'number' && extension.disable_reasons !== 0)) continue;
    const directory = path.resolve(profileDir, 'Extensions', extension.path);
    const manifest = extension.manifest ?? await readJson(path.join(directory, 'manifest.json'));
    if (!Array.isArray(manifest?.content_scripts) || !manifest.content_scripts.some(script =>
      Array.isArray(script?.matches) && script.matches.includes('https://' + host + '/*'))) continue;
    let title = manifest.name ?? '';
    const locale = manifest.default_locale;
    const key = /^__MSG_(\w+)__$/.exec(title)?.[1];
    if (key && /^[a-z]{2,3}(?:_[A-Za-z]+)?$/i.test(locale)) {
      const messages = await readJson(path.join(directory, '_locales', locale, 'messages.json'));
      title = messages?.[key]?.message ?? title;
    }
    if (/rtl[\s_-]*ai[\s_-]*studio|rtl font (?:extention|extension)/i.test(title + ' ' + directory)) return true;
  }
  return false;
}

export async function chromeProfiles(harness) {
  const url = chatUrls.get(harness);
  if (!process.env.LOCALAPPDATA || !url) return [];
  const directory = path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'User Data');
  const { profile } = await readJson(path.join(directory, 'Local State')) ?? {};
  const host = new URL(url).hostname;
  return Promise.all(Object.entries(profile?.info_cache ?? {}).filter(([id]) => /^(Default|Profile \d+)$/.test(id))
    .map(async ([id, entry]) => ({
      id, name: typeof entry?.name === 'string' ? entry.name : id, current: profile.last_used === id,
      rtlReady: await hasRtlAiStudio(path.join(directory, id), host),
    })));
}

export async function openWebChat(harness, profile, mode = 'window') {
  const url = chatUrls.get(harness);
  if (!url) throw new Error('Choose Kimi or Gemini for the web chat window.');
  if (mode !== 'window' && mode !== 'tab') throw new Error('Choose a Chrome window or tab.');
  if (profile && !(await chromeProfiles(harness)).some(entry => entry.id === profile)) throw new Error('The selected Chrome profile could not be found.');
  const args = [];
  if (profile) args.push(`--profile-directory=${profile}`);
  args.push(mode === 'window' ? `--app=${url}` : url);
  const locations = [process.env.ProgramW6432, process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA];
  for (const directory of new Set(locations.filter(Boolean))) {
    const chrome = path.join(directory, 'Google', 'Chrome', 'Application', 'chrome.exe');
    if (!(await stat(chrome).catch(() => null))?.isFile()) continue;
    const child = spawn(chrome, args, { shell: false, detached: true, stdio: 'ignore' });
    await new Promise((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject); });
    child.unref();
    return;
  }
  throw new Error('Google Chrome was not found.');
}
