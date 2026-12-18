import { execFile } from 'node:child_process';
import { realpath } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { createInstaller, normalizeInstallPath, rememberInstallPath, savedInstallPath } from './install.mjs';

const exec = promisify(execFile);
const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const probe = String.raw`
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$paths = [Collections.Generic.List[object]]::new()
function Add-Hint($value, $source) {
  if ($value -is [string] -and $value.Trim()) {
    $paths.Add(@{ path = [Environment]::ExpandEnvironmentVariables($value.Trim()); source = $source })
  }
}
function Add-CommandHint($value, $source) {
  if ($value -isnot [string]) { return }
  if ($value -match '^\s*"([^"]+\.exe)"' -or $value -match '^\s*([A-Za-z]:\\.*?\.exe)(?=\s|,|$)') {
    $file = $Matches[1]
    if ($file -match '\\Antigravity\.exe$') { Add-Hint $file $source }
    elseif ($file -match '\\(?:Uninstall|unins)') { Add-Hint (Split-Path -Parent $file) $source }
  }
}

Get-Process -Name Antigravity -ErrorAction SilentlyContinue | ForEach-Object { Add-Hint $_.Path 'running' }
Get-Command -Name Antigravity.exe -CommandType Application -All -ErrorAction SilentlyContinue | ForEach-Object { Add-Hint $_.Path 'path' }
foreach ($hive in @('HKCU:', 'HKLM:')) {
  foreach ($view in @('SOFTWARE', 'SOFTWARE\WOW6432Node')) {
    $base = "$hive\$view\Microsoft\Windows\CurrentVersion"
    $app = Get-Item -LiteralPath "$base\App Paths\Antigravity.exe" -ErrorAction SilentlyContinue
    if ($app) { Add-CommandHint ($app.GetValue('')) 'registry' }
    Get-ChildItem -LiteralPath "$base\Uninstall" -ErrorAction SilentlyContinue | ForEach-Object {
      $props = Get-ItemProperty -LiteralPath $_.PSPath -ErrorAction SilentlyContinue
      if ($props.DisplayName -match '^(?:Google\s+)?Antigravity(?:$|\s|[-(])') {
        Add-Hint $props.InstallLocation 'registry'
        Add-CommandHint $props.DisplayIcon 'registry'
        Add-CommandHint $props.UninstallString 'registry'
      }
    }
  }
}
try {
  $shell = New-Object -ComObject WScript.Shell
  foreach ($folder in @('Programs', 'CommonPrograms', 'DesktopDirectory', 'CommonDesktopDirectory')) {
    $dir = [Environment]::GetFolderPath($folder)
    if (!$dir) { continue }
    $links = if ($folder -like '*Programs') {
      Get-ChildItem -LiteralPath $dir -Recurse -File -Filter '*Antigravity*.lnk' -ErrorAction SilentlyContinue
    } else {
      Get-ChildItem -LiteralPath $dir -File -Filter '*Antigravity*.lnk' -ErrorAction SilentlyContinue
    }
    foreach ($link in $links) {
      try { Add-CommandHint ($shell.CreateShortcut($link.FullName).TargetPath) 'shortcut' } catch {}
    }
  }
} catch {}
ConvertTo-Json -InputObject @($paths.ToArray()) -Compress
`;

const picker = String.raw`
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Windows.Forms
$dialog = [System.Windows.Forms.OpenFileDialog]::new()
try {
  $dialog.Title = 'Select Antigravity.exe'
  $dialog.Filter = 'Antigravity.exe|Antigravity.exe'
  $dialog.FileName = 'Antigravity.exe'
  $dialog.CheckFileExists = $true
  $dialog.RestoreDirectory = $true
  if ($env:RTL_ES_PICKER_DIR -and (Test-Path -LiteralPath $env:RTL_ES_PICKER_DIR -PathType Container)) {
    $dialog.InitialDirectory = $env:RTL_ES_PICKER_DIR
  }
  if ($dialog.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
    [Console]::Write($dialog.FileName)
  }
} finally {
  $dialog.Dispose()
}
`;

export const samePath = (a, b) => a.toLowerCase() === b.toLowerCase();

function runPowerShell(script, options = {}) {
  return exec(powershell, ['-NoProfile', '-NonInteractive', '-STA', '-Command', script], {
    windowsHide: true, timeout: 9000, maxBuffer: 256 * 1024, ...options,
  });
}

async function windowsHints() {
  if (process.platform !== 'win32') return [];
  try {
    const { stdout } = await runPowerShell(probe);
    const hints = JSON.parse(stdout.trim());
    return Array.isArray(hints) ? hints : [];
  } catch {
    return [];
  }
}

function conventionalPaths() {
  const roots = [
    [process.env.LOCALAPPDATA, 'Programs'],
    [process.env.LOCALAPPDATA],
    [path.join(homedir(), 'AppData', 'Local'), 'Programs'],
    [process.env.ProgramW6432],
    [process.env.ProgramFiles],
    [process.env['ProgramFiles(x86)']],
  ];
  return roots.filter(([root]) => root).flatMap(parts => ['antigravity', path.join('Google', 'Antigravity')]
    .map(folder => ({ path: path.join(...parts, folder), source: 'standard' })));
}

async function candidate(input, source) {
  try {
    const dir = normalizeInstallPath(await realpath(normalizeInstallPath(input)));
    return { path: dir, source };
  } catch {
    return null;
  }
}

export async function discoverInstallation(override = process.env.RTL_ES_INSTALL_DIR) {
  const [remembered, hints] = await Promise.all([savedInstallPath(), windowsHints()]);
  const locations = [
    ...(override ? [{ path: override, source: 'override' }] : []),
    ...(remembered ? [{ path: remembered, source: 'remembered' }] : []),
    ...hints,
    ...conventionalPaths(),
  ];
  const candidates = [];
  const seen = new Set();
  for (const hint of locations.slice(0, 80)) {
    const item = await candidate(hint.path, hint.source);
    if (!item || seen.has(item.path.toLowerCase())) continue;
    seen.add(item.path.toLowerCase());
    const result = await createInstaller(item.path).status();
    if (result.productVerified) candidates.push({ ...item, version: result.version, state: result.state });
  }
  const compatible = candidates.filter(item => item.state === 'ready' || item.state === 'installed');
  const explicit = candidates.find(item => item.source === 'override' || item.source === 'remembered');
  const pool = compatible.length ? compatible : candidates;
  const chosen = override ? candidates.find(item => item.source === 'override') : explicit || (pool.length === 1 ? pool[0] : null);
  const installation = chosen
    ? { ...await createInstaller(chosen.path).status({ inspectExe: true }), source: chosen.source }
    : { state: candidates.length ? 'choose' : 'missing' };
  return { installation, candidates };
}

export async function selectInstallation(input) {
  const dir = normalizeInstallPath(input);
  const item = await candidate(dir, 'manual');
  if (!item) throw new Error('This location is not a verified Antigravity Desktop installation.');
  const result = await createInstaller(item.path).status({ inspectExe: true });
  if (!result.productVerified) throw new Error('This location is not a verified Antigravity Desktop installation.');
  await rememberInstallPath(item.path);
  return { ...result, source: item.source };
}

export async function browseInstallation(initialDir) {
  const { stdout } = await runPowerShell(picker, {
    timeout: 120000, env: { ...process.env, RTL_ES_PICKER_DIR: initialDir || '' },
  });
  return stdout.trim() || null;
}
