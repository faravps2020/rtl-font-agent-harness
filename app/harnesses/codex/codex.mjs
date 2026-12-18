import { readFile } from 'node:fs/promises';
import { readArchive } from '../../server/asar.mjs';
import { msixDesktop } from '../../server/msix.mjs';
import { getSettings, savePreferences } from '../../server/state.mjs';
import config from '../../inject/config.cjs';

const themePrefix = 'codex-theme-v1:';
const familyNames = { iranyekan: 'IRANYekanWeb', ganjname: 'GanjNameh Sans' };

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
  const { status, verified, launch, archiveFile } = msixDesktop(installDir, harness, 'native');
  const preferences = () => getSettings(harness.id);
  const saveSettings = input => savePreferences(harness.id, input);

  async function theme(original, input) {
    await verified();
    const result = codexContentTheme(original, input);
    await saveSettings(result.settings);
    return result;
  }

  async function validate() {
    const info = await verified();
    const archive = readArchive(await readFile(archiveFile));
    const pkg = JSON.parse(archive.get('package.json')?.toString() || '{}');
    if (pkg.name !== 'openai-codex-electron' || !/^\d+\.\d+\.\d+$/.test(pkg.version)) {
      throw new Error('Unrecognized Codex Desktop archive.');
    }
    return { version: info.version, electronAppVersion: pkg.version, profile: harness.profile,
      themeFormat: themePrefix.slice(0, -1), uiFontSize: { min: 11, max: 16 } };
  }

  const nativeAppearance = () => { throw new Error('Use the Appearance settings in Codex Desktop.'); };
  return { status, preferences, saveSettings, theme, launch, validate, install: nativeAppearance,
    restore: nativeAppearance, close: nativeAppearance };
}
