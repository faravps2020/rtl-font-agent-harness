import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const escapePattern = value => value.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');

export function msixDesktop(installDir, harness, delivery) {
  const { msix, executable } = harness;
  const exeFile = path.join(installDir, executable);
  const archiveFile = path.join(installDir, 'resources', 'app.asar');
  const packageDir = path.dirname(installDir);
  const packageFolder = new RegExp(
    '^' + escapePattern(msix.name) + '_(\\d+\\.\\d+\\.\\d+\\.\\d+)_(?:x64|arm64)__' + escapePattern(msix.publisher) + '$', 'i',
  );
  const identityTag = new RegExp('<Identity\\b[^>]*\\bName="' + escapePattern(msix.name) + '"', 'i');
  const appTag = new RegExp('<Application\\b(?=[^>]*\\bId="' + escapePattern(msix.appId) +
    '")(?=[^>]*\\bExecutable="app[\\\\/]' + escapePattern(executable) + '")', 'i');

  async function status() {
    const common = { id: harness.id, installDir, exeFile, archiveFile, testedVersion: harness.testedVersion,
      revision: harness.patchRevision, delivery };
    const identity = packageFolder.exec(path.basename(packageDir));
    if (!identity || path.basename(installDir).toLowerCase() !== 'app') return { ...common, state: 'missing' };
    try {
      const [manifest, exe, archive] = await Promise.all([
        fs.readFile(path.join(packageDir, 'AppxManifest.xml'), 'utf8'), fs.stat(exeFile), fs.stat(archiveFile),
      ]);
      if (!exe.isFile() || !archive.isFile() || !identityTag.test(manifest) || !appTag.test(manifest)) {
        return { ...common, state: 'missing' };
      }
      return { ...common, productVerified: true, version: identity[1], state: delivery };
    } catch (error) {
      return { ...common, state: error.code === 'ENOENT' ? 'missing' : 'unsupported', detail: error.message };
    }
  }

  async function verified() {
    const info = await status();
    if (!info.productVerified) throw new Error('This location is not a verified desktop harness installation.');
    return info;
  }

  async function launch() {
    await verified();
    const child = spawn(path.join(process.env.SystemRoot || 'C:\\Windows', 'explorer.exe'),
      ['shell:AppsFolder\\' + msix.name + '_' + msix.publisher + '!' + msix.appId], { detached: true, stdio: 'ignore' });
    await new Promise((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject); });
    child.unref();
  }

  return { archiveFile, status, verified, launch };
}
