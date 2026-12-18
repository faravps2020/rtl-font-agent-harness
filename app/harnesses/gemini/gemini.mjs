import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const buildFolder = /^app-\d+\.\d+\.\d+$/i;
export const geminiVersion = /^\d+\.\d+\.\d+$/;

export function resolveGeminiBuild(dir) {
  if (buildFolder.test(path.basename(dir))) return dir;
  try {
    const builds = readdirSync(dir, { withFileTypes: true })
      .filter(entry => entry.isDirectory() && buildFolder.test(entry.name))
      .map(entry => path.join(dir, entry.name))
      .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
    return builds.find(build => existsSync(path.join(build, 'Gemini.exe')) &&
      existsSync(path.join(build, 'resources', 'app.asar')) &&
      existsSync(path.join(build, 'GEMINI_BUILD_INFO.txt'))) ?? dir;
  } catch {
    return dir;
  }
}

export function geminiInstallRoot(dir) {
  return buildFolder.test(path.basename(dir)) ? path.dirname(dir) : dir;
}

export async function readGeminiBuildVersion(dir) {
  const build = await readFile(path.join(dir, 'GEMINI_BUILD_INFO.txt'), 'utf8');
  return /^version=(\d+\.\d+\.\d+)\r?$/m.exec(build)?.[1];
}
