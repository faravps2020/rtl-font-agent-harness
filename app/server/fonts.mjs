// Installs the bundled Persian fonts (app/fonts/**/*.ttf|otf) for the current Windows user, once.
//
// How it works
// - Per-user install (no administrator rights, Windows 10 1809+): files are copied to
//   %LOCALAPPDATA%\Microsoft\Windows\Fonts as "RTL-ES-<folder>--<file>" and registered under
//   HKCU\Software\Microsoft\Windows NT\CurrentVersion\Fonts as "RTL ES <file> (TrueType)".
//   The prefix makes our files easy to recognise and to remove, and never overwrites a font the user installed himself.
// - A fingerprint file next to the fonts (app/fonts/.installed-fonts.json) records the SHA-256 of the whole font set,
//   the machine and the Windows user. When it matches (and the installed files still exist) the next start does nothing.
//   A different machine/user, a changed font set or a missing file triggers an automatic re-install.
// - Apps that were already running must be restarted to see new fonts (a WM_FONTCHANGE broadcast is sent as well).
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { hostname, userInfo } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { writeAtomic } from './state.mjs';

const exec = promisify(execFile);
const fontsRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'fonts');
export const fingerprintFile = path.join(fontsRoot, '.installed-fonts.json');
const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const filePrefix = 'RTL-ES-';
const registryPrefix = 'RTL ES ';

const destination = () => process.env.RTL_ES_FONT_DEST ||
  path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Windows', 'Fonts');
const registryKey = () => process.env.RTL_ES_FONT_REGISTRY ||
  'HKCU:\\Software\\Microsoft\\Windows NT\\CurrentVersion\\Fonts';

function collect(dir, base = '') {
  return readdirSync(path.join(dir, base), { withFileTypes: true }).flatMap(entry => {
    const relative = base ? base + '/' + entry.name : entry.name;
    if (entry.isDirectory()) return collect(dir, relative);
    return /\.(ttf|otf)$/i.test(entry.name) ? [relative] : [];
  });
}

function scan() {
  const fonts = collect(fontsRoot).sort().map(relative => {
    const bytes = readFileSync(path.join(fontsRoot, relative));
    const kind = bytes.toString('latin1', 0, 4) === 'OTTO' ? 'OpenType' : 'TrueType';
    const stem = path.basename(relative).replace(/\.[^.]+$/, '');
    return {
      relative, src: path.join(fontsRoot, relative), size: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      dst: path.join(destination(), filePrefix + relative.replace(/\//g, '--')),
      name: `${registryPrefix}${relative.includes('/') ? relative.split('/')[0] + ' ' : ''}${stem} (${kind})`,
    };
  });
  const fontSet = createHash('sha256').update(fonts.map(font => font.relative + ':' + font.sha256).join('\n')).digest('hex');
  return { fonts, fontSet };
}

function readFingerprint() {
  try { return JSON.parse(readFileSync(fingerprintFile, 'utf8')); } catch { return null; }
}

const identity = () => ({ machine: hostname(), user: userInfo().username });

export function fontStatus() {
  if (process.platform !== 'win32') return { state: 'unsupported', count: 0 };
  const { fonts, fontSet } = scan();
  const fingerprint = readFingerprint();
  const { machine, user } = identity();
  const sameSet = fingerprint?.fontSet === fontSet && fingerprint.machine === machine && fingerprint.user === user &&
    fingerprint.destination === destination();
  const missing = fonts.filter(font => !existsSync(font.dst)).length;
  return {
    state: sameSet && !missing ? 'installed' : 'needed', count: fonts.length, missing,
    installedAt: sameSet ? fingerprint.installedAt : null, destination: destination(), fingerprintFile,
  };
}

const installScript = String.raw`
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$job = $env:RTL_ES_FONT_JOB | ConvertFrom-Json
Add-Type -Namespace RtlEs -Name Native -MemberDefinition @'
[System.Runtime.InteropServices.DllImport("gdi32.dll", CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
public static extern int AddFontResource(string path);
[System.Runtime.InteropServices.DllImport("gdi32.dll", CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
public static extern bool RemoveFontResource(string path);
[System.Runtime.InteropServices.DllImport("user32.dll", CharSet = System.Runtime.InteropServices.CharSet.Auto)]
public static extern System.IntPtr SendMessageTimeout(System.IntPtr hWnd, uint Msg, System.UIntPtr wParam, System.IntPtr lParam, uint flags, uint timeout, out System.UIntPtr result);
'@
function Send-FontChange { $r = [UIntPtr]::Zero; [void][RtlEs.Native]::SendMessageTimeout([IntPtr]0xffff, 0x1D, [UIntPtr]::Zero, [IntPtr]::Zero, 2, 1000, [ref]$r) }

if ($job.action -eq 'uninstall') {
  $removed = 0; $failed = @()
  if (Test-Path -LiteralPath $job.registry) {
    $key = Get-Item -LiteralPath $job.registry
    foreach ($name in @($key.GetValueNames() | Where-Object { $_.StartsWith($job.registryPrefix) })) {
      $file = [string]$key.GetValue($name)
      try {
        [void][RtlEs.Native]::RemoveFontResource($file)
        Remove-ItemProperty -LiteralPath $job.registry -Name $name -Force
        if ([IO.File]::Exists($file) -and ([IO.Path]::GetFileName($file)).StartsWith($job.filePrefix)) { [IO.File]::Delete($file) }
        $removed++
      } catch { $failed += $name }
    }
  }
  Send-FontChange
  ConvertTo-Json @{ removed = $removed; failed = @($failed) } -Compress
} else {
  [void][IO.Directory]::CreateDirectory($job.dest)
  if (-not (Test-Path -LiteralPath $job.registry)) { [void](New-Item -Path $job.registry -Force) }
  $installed = 0; $unchanged = 0; $failed = @()
  foreach ($font in $job.fonts) {
    try {
      $same = [IO.File]::Exists($font.dst) -and (([IO.FileInfo]$font.dst).Length -eq $font.size)
      if ($same) { $unchanged++ } else { [IO.File]::Copy($font.src, $font.dst, $true); $installed++ }
      [void](New-ItemProperty -LiteralPath $job.registry -Name $font.name -Value $font.dst -PropertyType String -Force)
      [void][RtlEs.Native]::AddFontResource($font.dst)
    } catch { $failed += $font.relative }
  }
  Send-FontChange
  ConvertTo-Json @{ installed = $installed; unchanged = $unchanged; failed = @($failed) } -Compress
}
`;

async function runScript(job) {
  const { stdout } = await exec(powershell, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', installScript], {
    windowsHide: true, timeout: 90000, maxBuffer: 1024 * 1024,
    env: { ...process.env, RTL_ES_FONT_JOB: JSON.stringify({ registry: registryKey(), dest: destination(), registryPrefix, filePrefix, ...job }) },
  });
  return JSON.parse(stdout.trim());
}

let running = null;

export function installFonts({ force = false } = {}) {
  if (process.platform !== 'win32') return Promise.resolve({ state: 'unsupported', count: 0 });
  running ??= (async () => {
    const status = fontStatus();
    if (!force && status.state === 'installed') return { ...status, changed: false };
    const { fonts, fontSet } = scan();
    const result = await runScript({
      action: 'install',
      fonts: fonts.map(({ relative, src, dst, name, size }) => ({ relative, src, dst, name, size })),
    });
    if (!result.failed?.length) {
      await writeAtomic(fingerprintFile, JSON.stringify({
        schema: 1, fontSet, fontCount: fonts.length, ...identity(), destination: destination(),
        installedAt: new Date().toISOString(),
        note: 'Created by the panel after installing the bundled fonts for this Windows user. Delete it to force a re-install. Do not publish it.',
      }, null, 2) + '\n');
    }
    return { ...fontStatus(), changed: true, ...result };
  })().finally(() => { running = null; });
  return running;
}

export async function uninstallFonts() {
  if (process.platform !== 'win32') return { state: 'unsupported' };
  const result = await runScript({ action: 'uninstall' });
  await rm(fingerprintFile, { force: true });
  return { ...fontStatus(), ...result };
}
