import { execFile, spawn } from 'node:child_process';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { getSettings } from '../../server/state.mjs';

const exec = promisify(execFile);
const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const readVersion = String.raw`
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$version = [System.Diagnostics.FileVersionInfo]::GetVersionInfo($env:RTL_ES_CRAFTANYTHING_EXE)
@{ name = $version.ProductName; filename = $version.OriginalFilename; version = $version.ProductVersion } | ConvertTo-Json -Compress
`;

export const craftAnythingReason = 'craftanything-renderer';
export const craftAnythingDetail = 'Craft Anything uses a native egui interface. This panel detects and launches it. An appearance patch is unavailable.';

export function createCraftAnythingInstaller(installDir, harness) {
  const exeFile = path.join(installDir, harness.executable);

  async function status() {
    const common = { id: harness.id, installDir, exeFile, testedVersion: harness.testedVersion, delivery: 'diagnostics' };
    try {
      if (!(await stat(exeFile)).isFile()) return { ...common, state: 'missing' };
      const { stdout } = await exec(powershell, ['-NoProfile', '-NonInteractive', '-Command', readVersion], {
        env: { ...process.env, RTL_ES_CRAFTANYTHING_EXE: exeFile }, windowsHide: true, timeout: 5000, maxBuffer: 4096,
      });
      const product = JSON.parse(stdout);
      if (product.name !== harness.title || product.filename?.toLowerCase() !== harness.executable || !harness.version.test(product.version ?? '')) {
        return { ...common, state: 'unsupported' };
      }
      return { ...common, productVerified: true, version: product.version, state: 'unsupported', reason: craftAnythingReason, detail: craftAnythingDetail };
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
    const { version, reason, detail } = await verified();
    return { version, profile: harness.profile, delivery: 'diagnostics', appearance: false, reason, detail };
  }

  const unavailable = () => { throw new Error(craftAnythingDetail); };
  return { status, launch, validate, preferences: () => getSettings(harness.id), install: unavailable,
    restore: unavailable, close: unavailable, saveSettings: unavailable };
}
