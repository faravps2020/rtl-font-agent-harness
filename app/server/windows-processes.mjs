import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const processScript = String.raw`
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$target = $env:RTL_ES_TARGET_EXE
$image = [System.IO.Path]::GetFileNameWithoutExtension($target)
$family = $env:RTL_ES_PACKAGE_FAMILY
$packagePattern = if ($family) {
  $name,$publisher = $family -split '_',2
  '^' + [regex]::Escape($name) + '_\d+\.\d+\.\d+\.\d+_(?:x64|arm64)__' + [regex]::Escape($publisher) + '$'
}
$unknown = 0
$matched = @()
$acted = 0
foreach ($p in @(Get-Process -Name $image -ErrorAction SilentlyContinue)) {
  if (!$p.Path) { $unknown++; continue }
  if ($p.Path -ne $target) {
    if (!$packagePattern) { continue }
    $folder = Split-Path -Parent $p.Path
    if ((Split-Path -Leaf $folder) -ne 'app' -or (Split-Path -Leaf (Split-Path -Parent $folder)) -notmatch $packagePattern) { continue }
  }
  $matched += $p
}
foreach ($p in $matched) {
  try {
    if ($env:RTL_ES_PROCESS_ACTION -eq 'force') {
      if ($p.Path -eq $target) { Stop-Process -InputObject $p -ErrorAction Stop; $acted++ }
    } elseif ($env:RTL_ES_PROCESS_ACTION -eq 'close' -and $p.MainWindowHandle -ne 0) {
      if ($p.CloseMainWindow()) { $acted++ }
    }
  } catch {}
}
ConvertTo-Json -InputObject @{ matched = $matched.Count; unknown = $unknown; acted = $acted } -Compress
`;

export async function inspectProcesses(exe, action = 'inspect', packageFamily = '') {
  if (process.platform !== 'win32') throw new Error('This panel targets Windows.');
  if (!['inspect', 'close', 'force'].includes(action)) throw new Error('Unknown process action.');
  const { stdout } = await exec(powershell, ['-NoProfile', '-NonInteractive', '-Command', processScript], {
    windowsHide: true, timeout: 8000,
    env: { ...process.env, RTL_ES_TARGET_EXE: exe, RTL_ES_PROCESS_ACTION: action,
      RTL_ES_PACKAGE_FAMILY: action === 'inspect' ? packageFamily : '' },
  });
  return JSON.parse(stdout.trim());
}
