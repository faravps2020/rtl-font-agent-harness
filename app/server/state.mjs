import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import config from '../inject/config.cjs';

const stateDir = path.resolve(process.env.RTL_ES_STATE_DIR ||
  path.join(process.env.LOCALAPPDATA || path.join(homedir(), 'AppData', 'Local'), 'RTL Font Agent Harness'));

export async function readOptional(file) {
  try {
    return await fs.readFile(file);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

export async function writeAtomic(file, bytes) {
  const temporary = file + '.' + randomUUID() + '.tmp';
  const handle = await fs.open(temporary, 'wx', 0o600);
  try {
    try {
      await handle.writeFile(bytes);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await fs.rename(temporary, file);
  } finally {
    await fs.rm(temporary, { force: true });
  }
}

async function readState(file) {
  const bytes = await readOptional(file);
  try {
    return bytes ? JSON.parse(bytes.toString()) : null;
  } catch {
    return null;
  }
}

async function store(file, value) {
  await fs.mkdir(stateDir, { recursive: true });
  await writeAtomic(file, JSON.stringify(value, null, 2) + '\n');
}

export async function getSettings(id, activeSettings) {
  const saved = await readState(path.join(stateDir, id + '-settings.json'));
  const active = !saved && activeSettings ? await readState(activeSettings) : null;
  return config.normalize(saved ?? active ?? (id === 'codex' ? { layout: 'fit' } : null), id);
}

export async function savePreferences(id, input) {
  const settings = config.normalize(input, id);
  if (settings.font === 'custom' && !settings.customFont) throw new Error('Enter the name of an installed Windows font.');
  await store(path.join(stateDir, id + '-settings.json'), settings);
  return { settings, installed: false };
}

const installationFile = id => path.join(stateDir, id + '-installation.json');
export async function savedInstallPath(id) {
  return (await readState(installationFile(id)))?.path ?? null;
}
export async function rememberInstallPath(id, dir) {
  await store(installationFile(id), { path: dir });
}

const autoRepairFile = id => path.join(stateDir, id + '-auto-repair.json');
export async function autoRepairPath(id) {
  const saved = await readState(autoRepairFile(id));
  return typeof saved?.path === 'string' ? saved.path : null;
}
export async function setAutoRepairPath(id, dir) {
  await store(autoRepairFile(id), { path: dir });
}

export async function settingsBytes(settings) {
  return Buffer.from(JSON.stringify(settings, null, 2) + '\n');
}

// Panel-wide interface preferences (language, theme). Kept in the state dir because the panel port changes on every run,
// so browser storage cannot be relied on to remember them.
export const uiThemes = Object.freeze(['system', 'light', 'dark', 'reading']);
const uiFile = path.join(stateDir, 'panel-preferences.json');
export async function getUiPreferences() {
  const saved = await readState(uiFile);
  return {
    language: typeof saved?.language === 'string' ? saved.language : 'en',
    theme: uiThemes.includes(saved?.theme) ? saved.theme : 'system',
  };
}
export async function saveUiPreferences(patch) {
  const preferences = { ...await getUiPreferences(), ...patch };
  await store(uiFile, preferences);
  return preferences;
}
