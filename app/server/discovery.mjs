import { execFile } from 'node:child_process';
import { readdir, realpath } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { createInstaller, getHarness, normalizeInstallPath } from './install.mjs';
import { rememberInstallPath, savedInstallPath } from './state.mjs';
import { hermesInstallHints } from '../harnesses/hermes/hermes.mjs';
import { qwenWorkCurrentInstall } from '../harnesses/qwenwork/qwenwork-compat.mjs';
import { geminiInstallRoot } from '../harnesses/gemini/gemini.mjs';
import { activeCodexDirectory } from '../harnesses/codex/codex.mjs';

const exec = promisify(execFile);
const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const probe = String.raw`
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$paths = [Collections.Generic.List[object]]::new()
$exeName = $env:RTL_ES_EXE_NAME
$image = [IO.Path]::GetFileNameWithoutExtension($exeName)
$exePattern = '\\' + [regex]::Escape($exeName) + '$'
$productNames = @($image, $env:RTL_ES_REGISTRY_NAME) | Where-Object { $_ } | ForEach-Object { [regex]::Escape($_) }
$productPattern = '^(?:Google\s+)?(?:' + ($productNames -join '|') + ')(?:$|\s|[-(])'
function Add-Hint($value, $source) {
  if ($value -is [string] -and $value.Trim()) {
    $paths.Add(@{ path = [Environment]::ExpandEnvironmentVariables($value.Trim()); source = $source })
  }
}
function Add-CommandHint($value, $source) {
  if ($value -isnot [string]) { return }
  if ($value -match '^\s*"([^"]+\.exe)"' -or $value -match '^\s*([A-Za-z]:\\.*?\.exe)(?=\s|,|$)') {
    $file = $Matches[1]
    if ($file -match $exePattern) { Add-Hint $file $source }
    elseif ($file -match '\\(?:Uninstall|unins)') { Add-Hint (Split-Path -Parent $file) $source }
  }
}

Get-Process -Name $image -ErrorAction SilentlyContinue | ForEach-Object { Add-Hint $_.Path 'running' }
if ($env:RTL_ES_MSIX_NAME -and $env:RTL_ES_MSIX_PUBLISHER) {
  $packageName = $env:RTL_ES_MSIX_NAME
  $family = '{0}_{1}' -f $packageName, $env:RTL_ES_MSIX_PUBLISHER
  $packagePattern = '{0}_*__{1}' -f $packageName, $env:RTL_ES_MSIX_PUBLISHER
  try {
    Get-AppxPackage -Name $packageName -ErrorAction Stop | Where-Object { $_.PackageFamilyName -eq $family -and $_.InstallLocation } |
      ForEach-Object { Add-Hint (Join-Path $_.InstallLocation 'app') 'appx' }
  } catch {}
  $packages = 'HKCU:\Software\Classes\Local Settings\Software\Microsoft\Windows\CurrentVersion\AppModel\Repository\Packages'
  Get-ChildItem -LiteralPath $packages -ErrorAction SilentlyContinue | Where-Object { $_.PSChildName -like $packagePattern } |
    ForEach-Object {
      $root = $_.GetValue('PackageRootFolder')
      if ($root) { Add-Hint (Join-Path $root 'app') 'appx' }
    }
}
Get-Command -Name $exeName -CommandType Application -All -ErrorAction SilentlyContinue | ForEach-Object { Add-Hint $_.Path 'path' }
foreach ($hive in @('HKCU:', 'HKLM:')) {
  foreach ($view in @('SOFTWARE', 'SOFTWARE\WOW6432Node')) {
    $base = "$hive\$view\Microsoft\Windows\CurrentVersion"
    $app = Get-Item -LiteralPath "$base\App Paths\$exeName" -ErrorAction SilentlyContinue
    if ($app) { Add-CommandHint ($app.GetValue('')) 'registry' }
    Get-ChildItem -LiteralPath "$base\Uninstall" -ErrorAction SilentlyContinue | ForEach-Object {
      $props = Get-ItemProperty -LiteralPath $_.PSPath -ErrorAction SilentlyContinue
      if ($props.DisplayName -match $productPattern) {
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
      Get-ChildItem -LiteralPath $dir -Recurse -File -Filter ('*' + $image + '*.lnk') -ErrorAction SilentlyContinue
    } else {
      Get-ChildItem -LiteralPath $dir -File -Filter ('*' + $image + '*.lnk') -ErrorAction SilentlyContinue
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
  $dialog.Title = 'Select ' + $env:RTL_ES_EXE_NAME
  $dialog.Filter = $env:RTL_ES_EXE_NAME + '|' + $env:RTL_ES_EXE_NAME
  $dialog.FileName = $env:RTL_ES_EXE_NAME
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

async function windowsHints(harness) {
  if (process.platform !== 'win32') return [];
  try {
    const { stdout } = await runPowerShell(probe, {
      env: { ...process.env, RTL_ES_EXE_NAME: harness.executable,
        RTL_ES_REGISTRY_NAME: harness.registryName ?? '', RTL_ES_MSIX_NAME: harness.msix?.name ?? '',
        RTL_ES_MSIX_PUBLISHER: harness.msix?.publisher ?? '' },
    });
    const hints = JSON.parse(stdout.trim());
    return Array.isArray(hints) ? hints : [];
  } catch {
    return [];
  }
}

async function conventionalPaths(harness) {
  const roots = [
    [process.env.LOCALAPPDATA, 'Programs'],
    [process.env.LOCALAPPDATA],
    [path.join(homedir(), 'AppData', 'Local'), 'Programs'],
    [process.env.ProgramW6432],
    [process.env.ProgramFiles],
    [process.env['ProgramFiles(x86)']],
  ];
  const directories = [...new Set(roots.filter(([root]) => root).flatMap(parts =>
    [harness.folder, ...(harness.id === 'antigravity' ? [path.join('Google', 'Antigravity')] : [])]
      .map(folder => path.join(...parts, folder))))];
  const versioned = harness.versionedFolder ? (await Promise.all(directories.map(async dir => {
    const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
    return entries.filter(entry => entry.isDirectory() && /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(entry.name))
      .map(entry => path.join(dir, entry.name));
  }))).flat() : [];
  return [...directories, ...versioned].map(dir => ({ path: dir, source: 'standard' }));
}

async function candidate(input, source, id) {
  try {
    const dir = normalizeInstallPath(await realpath(normalizeInstallPath(input, id)), id);
    return { path: dir, source };
  } catch {
    return null;
  }
}

async function activeQwenWork(candidates, remembered) {
  const activePaths = await Promise.all(candidates.map(item => qwenWorkCurrentInstall(item.path)));
  const active = candidates.filter(item => activePaths.some(dir => dir && samePath(dir, item.path)));
  const chosen = active.find(item => remembered && samePath(path.dirname(item.path), path.dirname(remembered.path)))
    ?? (active.length === 1 ? active[0] : null);
  if (chosen) chosen.source = 'updater';
  return chosen;
}

const installOverrides = { t3code: 'RTL_ES_T3CODE_DIR', hermes: 'RTL_ES_HERMES_DIR', antigravity: 'RTL_ES_INSTALL_DIR', deepseek: 'RTL_ES_DEEPSEEK_DIR', qwenwork: 'RTL_ES_QWENWORK_DIR', autoclaw: 'RTL_ES_AUTOCLAW_DIR', opencode: 'RTL_ES_OPENCODE_DIR', cursor: 'RTL_ES_CURSOR_DIR', kiro: 'RTL_ES_KIRO_DIR', vibe: 'RTL_ES_VIBE_DIR', accio: 'RTL_ES_ACCIO_DIR', craftanything: 'RTL_ES_CRAFTANYTHING_DIR', kimi: 'RTL_ES_KIMI_DIR', gemini: 'RTL_ES_GEMINI_DIR', workbuddy: 'RTL_ES_WORKBUDDY_DIR', claude: 'RTL_ES_CLAUDE_DIR', codex: 'RTL_ES_CODEX_DIR' };

export async function discoverInstallation(id = 'antigravity', override = process.env[installOverrides[id]]) {
  const harness = getHarness(id);
  const [remembered, hints, standard, launchHints, codexDir] = await Promise.all([
    savedInstallPath(id), windowsHints(harness), conventionalPaths(harness),
    id === 'hermes' && !override ? hermesInstallHints().catch(() => []) : [],
    id === 'codex' && !override ? activeCodexDirectory() : null,
  ]);
  const activeSibling = id === 'qwenwork' && !override && remembered ? await qwenWorkCurrentInstall(remembered) : null;
  const locations = [
    ...(override ? [{ path: override, source: 'override' }] : []),
    ...(codexDir ? [{ path: codexDir, source: 'appx' }] : []),
    ...(remembered ? [{ path: remembered, source: 'remembered' }] : []),
    ...(activeSibling ? [{ path: activeSibling, source: 'updater' }] : []),
    ...hints,
    ...launchHints,
    ...standard,
  ];
  const candidates = [];
  const seen = new Set();
  for (const hint of locations.slice(0, 80)) {
    const item = await candidate(hint.path, hint.source, id);
    if (!item || seen.has(item.path.toLowerCase())) continue;
    seen.add(item.path.toLowerCase());
    const result = await createInstaller(item.path, id).status();
    if (result.productVerified) candidates.push({ ...item, version: result.version, state: result.state });
  }
  const compatible = candidates.filter(item => ['ready', 'installed', 'snippet', 'native', 'builtin'].includes(item.state));
  const explicit = candidates.find(item => item.source === 'override' || item.source === 'remembered');
  const active = id === 'qwenwork' && !override ? await activeQwenWork(candidates, explicit) :
    codexDir && candidates.find(item => samePath(item.path, codexDir));
  const pool = compatible.length ? compatible : candidates;
  const chosen = override ? candidates.find(item => item.source === 'override') :
    active || explicit || (pool.length === 1 ? pool[0] : (harness.msix || harness.versionedFolder) ? pool.find(item => item.source === 'running') : null);
  const installation = chosen
    ? { ...await createInstaller(chosen.path, id).status({ inspectExe: true }), source: chosen.source }
    : { state: candidates.length ? 'choose' : 'missing' };
  return { installation, candidates };
}

export async function selectInstallation(id, input) {
  const dir = normalizeInstallPath(input, id);
  const item = await candidate(dir, 'manual', id);
  if (!item) throw new Error('This location is not a verified desktop harness installation.');
  const result = await createInstaller(item.path, id).status({ inspectExe: true });
  if (!result.productVerified) throw new Error('This location is not a verified desktop harness installation.');
  await rememberInstallPath(id, id === 'gemini' ? geminiInstallRoot(item.path) : item.path);
  return { ...result, source: item.source };
}

export async function browseInstallation(id, initialDir) {
  const { stdout } = await runPowerShell(picker, {
    timeout: 120000, env: { ...process.env, RTL_ES_PICKER_DIR: initialDir || '', RTL_ES_EXE_NAME: getHarness(id).executable },
  });
  return stdout.trim() || null;
}
