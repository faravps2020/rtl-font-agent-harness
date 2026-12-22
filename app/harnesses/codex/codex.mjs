import { execFile } from 'node:child_process';
import { readlink } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify } from 'node:util';
import { displayCompatibility } from './display-compat.mjs';
import { msixDesktop } from '../../server/msix.mjs';
import { getSettings, savePreferences } from '../../server/state.mjs';
import { inspectProcesses } from '../../server/windows-processes.mjs';
import config from '../../inject/config.cjs';
import { launchWithDisplay } from './display-launch.mjs';
import { errorFields, launchLog } from './launch-log.mjs';

const themePrefix = 'codex-theme-v1:';
const familyNames = { iranyekan: 'IRANYekanWeb', ganjname: 'GanjNameh Sans' };
const exec = promisify(execFile);
const packageFamily = 'OpenAI.Codex_2p2nqsd0c76g0';
const launchFailures = new Set(['CODEX_PIPE_ENDED', 'EACCES', 'EPERM', 'ENOENT', 'UNKNOWN']);
let launchingDisplay = false;
const quitFirst = () => new Error('Quit Codex from the system tray before opening it with chat settings.');

function packageAlias() {
  const local = process.env.LOCALAPPDATA;
  return local && path.join(local, 'Microsoft', 'WindowsApps', packageFamily, 'chatgpt-desktop.exe');
}

// Discovery hint only. The launcher independently verifies the Store signature,
// package location and exact alias target before starting either executable.
export async function activeCodexDirectory() {
  const alias = packageAlias();
  const target = alias && await readlink(alias).catch(() => null);
  return target && path.basename(target).toLowerCase() === 'chatgpt.exe' ? path.dirname(target) : null;
}

async function verifiedLaunchAlias(installDir, executable, log) {
  const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const script = String.raw`
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$principal = [Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())
$principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
Get-AppxPackage -Name OpenAI.Codex | Where-Object {
  $_.PackageFamilyName -eq 'OpenAI.Codex_2p2nqsd0c76g0' -and $_.SignatureKind -eq 'Store' -and $_.InstallLocation
} | Select-Object -ExpandProperty InstallLocation
`;
  const { stdout } = await exec(powershell, ['-NoProfile', '-NonInteractive', '-Command', script], {
    encoding: 'utf8', timeout: 10000, windowsHide: true,
  });
  const [admin, ...locations] = stdout.trim().split(/\r?\n/);
  log('panel elevated=' + (/^(true|false)$/i.test(admin) ? admin.toLowerCase() : 'unknown'));
  const registered = locations.some(location =>
    location && path.resolve(location, 'app').toLowerCase() === path.resolve(installDir).toLowerCase());
  if (!registered) throw new Error('The selected Codex installation is no longer registered. Scan again to find the current Store version.');
  const alias = packageAlias();
  log('Store registration verified');
  const destination = alias && await readlink(alias).catch(error => {
    log('readlink failed ' + errorFields(error));
    return null;
  });
  if (!destination || path.resolve(destination).toLowerCase() !== path.resolve(executable).toLowerCase()) {
    throw new Error('The package-specific Codex launch alias could not be verified.');
  }
  return alias;
}

export function codexContentTheme(original, input) {
  const settings = config.normalize(input, 'codex');
  const font = settings.font;
  const family = font === 'original' ? null : font === 'custom' ? settings.customFont :
    familyNames[font] ?? font[0].toUpperCase() + font.slice(1);
  if (family === '') throw new Error('Enter the name of an installed Windows font.');

  const invalid = () => new Error('Paste a theme exported using Copy theme in Codex.');
  const value = typeof original === 'string' ? original.trim() : '';
  if (!value.startsWith(themePrefix) || value.length > 6000) throw invalid();
  let share;
  try {
    const payload = value.slice(themePrefix.length);
    share = JSON.parse(payload.startsWith('{') ? payload : decodeURIComponent(payload));
  } catch {
    throw invalid();
  }
  const { theme, variant, codeThemeId } = share ?? {};
  const color = /^#[0-9a-f]{6}$/i;
  const fonts = theme?.fonts;
  if (!['light', 'dark'].includes(variant) || typeof codeThemeId !== 'string' || !codeThemeId ||
      !fonts || ![fonts.ui, fonts.code].every(font => font === null || typeof font === 'string') ||
      ![theme.accent, theme.surface, theme.ink, theme.semanticColors?.diffAdded, theme.semanticColors?.diffRemoved,
        theme.semanticColors?.skill].every(value => typeof value === 'string' && color.test(value)) ||
      typeof theme.opaqueWindows !== 'boolean' || !Number.isInteger(theme.contrast) || theme.contrast < 0 || theme.contrast > 100) {
    throw invalid();
  }
  fonts.content = family === null ? null : JSON.stringify(family);
  delete fonts.contentFace;
  return { settings, variant, code: themePrefix + encodeURIComponent(JSON.stringify(share)) };
}

export function createCodexInstaller(installDir, harness) {
  const desktop = msixDesktop(installDir, harness, 'native');
  const { verified, launch, archiveFile } = desktop;
  const preferences = () => getSettings(harness.id);
  const saveSettings = input => savePreferences(harness.id, input);

  async function status() {
    const info = await desktop.status();
    if (!info.productVerified) return { ...info, displaySupported: false };
    return { ...info, ...await displayCompatibility(archiveFile) };
  }

  async function launchDisplay(input) {
    if (launchingDisplay) throw new Error('Codex display launch is already in progress.');
    launchingDisplay = true;
    const { log, finish } = launchLog();
    let stage = 'verify installation';
    try {
      const info = await verified();
      log('MSIX=' + info.version);
      stage = 'check display compatibility';
      const check = await displayCompatibility(archiveFile);
      if (!check.displaySupported) {
        log('incompatible ' + check.displayReason + ' missing=' + (check.displayMissing?.join(',') || 'unknown'));
        throw new Error('Codex display compatibility failed: ' + check.displayReason);
      }
      log('display markers verified, Electron app=' + check.electronAppVersion);
      stage = 'verify Store registration and alias';
      const alias = await verifiedLaunchAlias(installDir, info.exeFile, log);
      log('alias destination verified');
      stage = 'settings';
      const settings = input === undefined ? await preferences() : config.normalize(input, harness.id);
      const running = async () => {
        const { matched, unknown } = await inspectProcesses(info.exeFile, 'inspect', packageFamily);
        log(stage + ' matched=' + matched + ' unknown=' + unknown);
        return Boolean(matched || unknown);
      };
      // A tray quit can leave renderer processes alive for a short time.
      stage = 'preflight';
      const deadline = Date.now() + 3000;
      while (await running()) {
        if (Date.now() >= deadline) throw quitFirst();
        await delay(350);
      }
      const failures = [];
      for (const [label, executable] of [['alias/chatgpt-desktop.exe', alias], ['direct/ChatGPT.exe', info.exeFile]]) {
        const number = failures.length + 1;
        stage = 'attempt ' + number + ' ' + label;
        const trace = event => log('[' + number + '] ' + event);
        log(stage + ' --remote-debugging-pipe');
        try {
          await launchWithDisplay(executable, installDir, settings, trace);
          return { launched: true, launchLog: finish(stage + ' display applied') };
        } catch (error) {
          trace('failed ' + errorFields(error));
          if (!launchFailures.has(error.code)) throw error;
          failures.push(error.code);
          await delay(650);
          stage = 'after attempt ' + number;
          if (await running()) throw new Error('Codex stayed open after closing the private connection. Quit it from the system tray and try again.');
        }
      }
      stage = 'both failed ' + failures.join(', ');
      throw new Error(`Both verified Codex launch paths failed (${failures.join(', ')}).`);
    } catch (error) {
      error.launchLog = finish('stopped: ' + stage + (error.code ? ' ' + errorFields(error) : ''));
      throw error;
    } finally {
      launchingDisplay = false;
    }
  }

  async function theme(original, input) {
    await verified();
    const result = codexContentTheme(original, input);
    await saveSettings(result.settings);
    return result;
  }

  async function validate() {
    const info = await verified();
    return { version: info.version, profile: harness.profile,
      themeFormat: themePrefix.slice(0, -1), uiFontSize: { min: 11, max: 16 },
      ...await displayCompatibility(archiveFile) };
  }

  const nativeAppearance = () => { throw new Error('Use the Appearance settings in Codex Desktop.'); };
  return { status, preferences, saveSettings, theme, launch, launchDisplay, validate, install: nativeAppearance,
    restore: nativeAppearance, close: nativeAppearance };
}
