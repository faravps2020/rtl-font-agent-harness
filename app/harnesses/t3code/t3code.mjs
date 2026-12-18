// T3 Code (https://github.com/t3-oss/t3-code): a desktop GUI that runs coding agents. Its own Settings → Appearance already
// offers font families/sizes, chat width and themes, so this harness is detection + launch only ("builtin" kind).
// Nothing in the app is ever modified.
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { readArchive } from '../../server/asar.mjs';
import { getSettings } from '../../server/state.mjs';

export function createT3CodeInstaller(installDir, harness) {
  const exeFile = path.join(installDir, harness.executable);
  const archiveFile = path.join(installDir, 'resources', 'app.asar');

  async function readPackage() {
    const archive = readArchive(await fs.readFile(archiveFile));
    const pkg = JSON.parse(archive.get('package.json')?.toString() || '{}');
    if (pkg.name !== harness.packageName || !harness.version.test(pkg.version)) throw new Error('Unrecognized T3 Code archive.');
    return pkg;
  }

  async function status() {
    const common = { id: harness.id, installDir, exeFile, archiveFile, testedVersion: harness.testedVersion, delivery: 'builtin' };
    try {
      const [exe, archive] = await Promise.all([fs.stat(exeFile), fs.stat(archiveFile)]);
      if (!exe.isFile() || !archive.isFile()) return { ...common, state: 'missing' };
      const pkg = await readPackage();
      return { ...common, productVerified: true, version: pkg.version, state: 'builtin' };
    } catch (error) {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return { ...common, state: 'missing' };
      return { ...common, state: 'unsupported', detail: error.message };
    }
  }

  async function verified() {
    const info = await status();
    if (!info.productVerified) throw new Error('This location is not a verified desktop harness installation.');
    return info;
  }

  async function launch() {
    await verified();
    const child = spawn(exeFile, [], { cwd: installDir, detached: true, stdio: 'ignore' });
    await new Promise((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject); });
    child.unref();
  }

  async function validate() {
    const info = await verified();
    return { version: info.version, profile: harness.profile, delivery: 'builtin' };
  }

  const builtin = () => { throw new Error('Use the Appearance settings inside T3 Code.'); };
  return { status, launch, validate, preferences: () => getSettings(harness.id), install: builtin, restore: builtin,
    close: builtin, saveSettings: builtin };
}
