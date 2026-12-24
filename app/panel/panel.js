'use strict';

/* Panel front end. Strings live in ./i18n/<code>.json; harness metadata (titles, kinds, versions) comes from the server. */

const $ = name => document.getElementById(name);
const form = $('settings-form');
const field = name => form.elements.namedItem(name);
const keys = ['direction', 'font', 'customFont', 'fontSize', 'lineHeight', 'layout', 'width'];
const fileMode = location.protocol === 'file:';

// Used only when the local server cannot be reached, so the picker still renders.
const fallbackHarnesses = [
  { id: 't3code', title: 'T3 Code', executable: 'T3 Code (Beta).exe', kind: 'builtin' },
  { id: 'hermes', title: 'Hermes Agent', executable: 'Hermes Agent.exe', kind: 'plugin' },
  { id: 'antigravity', title: 'Antigravity', executable: 'Antigravity.exe', kind: 'patch' },
  { id: 'deepseek', title: 'DeepSeek Harness', executable: 'DeepSeek Harness.exe', kind: 'patch' },
  { id: 'qwenwork', title: 'QwenWork', executable: 'QwenWork.exe', kind: 'patch' },
  { id: 'autoclaw', title: 'AutoClaw', executable: 'AutoClaw2.exe', kind: 'patch' },
  { id: 'opencode', title: 'OpenCode Desktop', executable: 'OpenCode.exe', kind: 'patch' },
  { id: 'cursor', title: 'Cursor', executable: 'Cursor.exe', kind: 'patch' },
  { id: 'kiro', title: 'Kiro', executable: 'Kiro.exe', kind: 'patch' },
  { id: 'vibe', title: 'Vibe', executable: 'Vibe.exe', kind: 'patch' },
  { id: 'accio', title: 'Accio Work', executable: 'Accio.exe', kind: 'patch' },
  { id: 'craftanything', title: 'Craft Anything', executable: 'craft-anything.exe', kind: 'diagnostics' },
  { id: 'kimi', title: 'Kimi Desktop', executable: 'Kimi.exe', kind: 'diagnostics' },
  { id: 'gemini', title: 'Gemini Desktop', executable: 'Gemini.exe', kind: 'diagnostics' },
  { id: 'workbuddy', title: 'WorkBuddy AI', executable: 'WorkBuddyAI.exe', kind: 'snippet' },
  { id: 'claude', title: 'Claude Desktop', executable: 'Claude.exe', kind: 'snippet' },
  { id: 'codex', title: 'Codex Desktop', executable: 'ChatGPT.exe', kind: 'native' },
];

let harnesses = fallbackHarnesses;
let languages = [{ code: 'en', name: 'English', native: 'English', dir: 'ltr' }];
let harness = null; // null = home screen
let switching = false;
let forceAvailable = false;
let installation = { state: 'pending' };
let candidates = [];
let settings = null;
let token = '';
let busy = false;
let refreshing = false;
let activeHash = '#/';
const drafts = new Map();
const cardInfo = new Map(); // id -> installation summary shown on the home cards

const meta = name => harnesses.find(item => item.id === name);

/* ---------- Internationalisation ---------- */
const dictionaries = new Map();
let fallbackDict = {};
let dict = {};
let languageCode = 'en';

function t(key, vars) {
  let text = dict[key] ?? fallbackDict[key] ?? key;
  if (vars) text = text.replace(/\{(\w+)\}/g, (match, name) => vars[name] ?? match);
  return text;
}

// Tiny safe formatter for guide text: **bold** and `code/keys`. Builds DOM nodes, never HTML.
function rich(text) {
  const fragment = document.createDocumentFragment();
  for (const part of text.split(/(\*\*[^*]+\*\*|`[^`]+`)/)) {
    if (!part) continue;
    if (part.startsWith('**')) {
      const node = document.createElement('strong');
      node.textContent = part.slice(2, -2);
      fragment.append(node);
    } else if (part.startsWith('`')) {
      const node = document.createElement('kbd');
      node.dir = 'ltr';
      node.textContent = part.slice(1, -1);
      fragment.append(node);
    } else {
      fragment.append(part);
    }
  }
  return fragment;
}

function applyStatic(root = document) {
  for (const node of root.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  for (const node of root.querySelectorAll('[data-i18n-rich]')) node.replaceChildren(rich(t(node.dataset.i18nRich)));
  for (const node of root.querySelectorAll('[data-i18n-attr]')) {
    for (const pair of node.dataset.i18nAttr.split(';')) {
      const [attribute, key] = pair.split(':');
      node.setAttribute(attribute, t(key));
    }
  }
}

async function loadDictionary(code) {
  if (!dictionaries.has(code)) {
    const response = await fetch('./i18n/' + encodeURIComponent(code) + '.json');
    if (!response.ok) throw new Error('Missing language file: ' + code);
    dictionaries.set(code, await response.json());
  }
  return dictionaries.get(code);
}

function buildFontOptions() {
  const select = field('font');
  const current = select.value;
  const label = option => t('font.' + option.id) === 'font.' + option.id ? option.label : t('font.' + option.id);
  const catalog = globalThis.rtlEsFontOptions ?? [];
  const ordered = [...catalog.filter(option => option.id === 'vazirmatn'), ...catalog.filter(option => option.id !== 'vazirmatn')];
  select.replaceChildren(
    ...ordered.map(option => new Option(label(option), option.id)),
    new Option(t('settings.font.original'), 'original'),
    new Option(t('settings.font.custom'), 'custom'),
  );
  select.value = [...select.options].some(option => option.value === current) ? current : 'vazirmatn';
}

async function setLanguage(code, { persist = false } = {}) {
  const info = languages.find(item => item.code === code) ?? languages[0];
  try {
    fallbackDict = await loadDictionary('en');
    dict = info.code === 'en' ? {} : await loadDictionary(info.code);
  } catch {
    dict = {};
  }
  languageCode = info.code;
  document.documentElement.lang = info.code;
  document.documentElement.dir = info.dir;
  $('lang-current').textContent = info.native;
  applyStatic();
  renderTheme();
  buildFontOptions();
  renderLanguageMenu();
  renderGrid();
  renderSwitcher();
  $('connection').textContent = t(token ? 'header.connected' : 'header.preview');
  if (harness) {
    renderHarnessHeader();
    setDiscovery({ installation, candidates });
    updatePreview();
  }
  if (persist && token) {
    fetch('./api/preferences', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-RTL-ES-Token': token },
      body: JSON.stringify({ language: info.code }),
    }).catch(() => {});
  }
}

function renderLanguageMenu() {
  const options = $('lang-options');
  options.replaceChildren(...languages.map(item => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'lang-option';
    button.setAttribute('role', 'menuitemradio');
    button.setAttribute('aria-checked', String(item.code === languageCode));
    button.dataset.code = item.code;
    const name = document.createElement('span');
    name.textContent = item.native;
    const small = document.createElement('small');
    small.textContent = item.name;
    button.append(name, small);
    return button;
  }));
}

function toggleLanguageMenu(open) {
  $('lang-menu').hidden = !open;
  $('lang-button').setAttribute('aria-expanded', String(open));
}

$('lang-button').addEventListener('click', () => toggleLanguageMenu($('lang-menu').hidden));
$('lang-options').addEventListener('click', event => {
  const button = event.target.closest('.lang-option');
  if (!button) return;
  toggleLanguageMenu(false);
  setLanguage(button.dataset.code, { persist: true });
});
document.addEventListener('click', event => { if (!$('lang').contains(event.target)) toggleLanguageMenu(false); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') toggleLanguageMenu(false); });

/* ---------- Theme: one icon button cycles system → light → dark → reading ---------- */
const themes = [['system', 'i-system'], ['light', 'i-sun'], ['dark', 'i-moon'], ['reading', 'i-book']];
let theme = document.documentElement.dataset.theme || 'system';

function renderTheme() {
  if (!themes.some(([mode]) => mode === theme)) theme = 'system';
  const [, icon] = themes.find(([mode]) => mode === theme);
  document.documentElement.dataset.theme = theme;
  $('theme-icon').setAttribute('href', '#' + icon);
  $('theme-button').dataset.mode = theme;
  const label = t('theme.label', { mode: t('theme.' + theme) });
  $('theme-button').setAttribute('aria-label', label);
  $('theme-button').title = label;
}

$('theme-button').addEventListener('click', () => {
  theme = themes[(themes.findIndex(([mode]) => mode === theme) + 1) % themes.length][0];
  renderTheme();
  if (token) {
    fetch('./api/preferences', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-RTL-ES-Token': token },
      body: JSON.stringify({ theme }),
    }).catch(() => {});
  }
});

/* ---------- Home: harness cards ---------- */
function cardStatus(info) {
  if (!token && !info) return { tone: '', text: t('card.offline') };
  if (!info) return { tone: 'busy', text: t('card.checking') };
  const version = info.version ? ' · v' + info.version : '';
  switch (info.state) {
    case 'installed': return info.needsUpgrade ? { tone: 'warn', text: t('card.update') + version } : { tone: 'good', text: t('card.patched') + version };
    case 'ready': return { tone: 'good', text: t('card.ready') + version };
    case 'snippet':
    case 'builtin':
    case 'native': return { tone: 'good', text: t('card.detected') + version };
    case 'unsupported': return { tone: 'warn', text: (info.productVerified ? t('card.blocked') : t('card.error')) + version };
    case 'choose': return { tone: 'warn', text: t('card.choose') };
    case 'missing': return { tone: '', text: t('card.notfound') };
    case 'offline': return { tone: '', text: t('card.offline') };
    default: return { tone: 'busy', text: t('card.checking') };
  }
}

function iconSvg(id, className) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', '#i-' + id);
  svg.append(use);
  return svg;
}

function setAppIcon(slot, id) {
  const iconKey = cardInfo.get(id)?.iconKey ?? meta(id)?.iconKey;
  const key = id + ':' + (iconKey ?? '');
  if (slot.dataset.iconKey === key) return;
  slot.dataset.iconKey = key;
  const current = slot.dataset.iconHarness === id && slot.querySelector('img:not([hidden])');
  slot.dataset.iconHarness = id;
  slot.replaceChildren(current || iconSvg(id, 'app-icon-fallback'));
  if (!iconKey) return;
  const image = document.createElement('img');
  image.alt = '';
  image.hidden = true;
  image.addEventListener('load', () => {
    if (image.parentNode !== slot) return;
    image.hidden = false;
    slot.replaceChildren(image);
  }, { once: true });
  image.addEventListener('error', () => {
    if (image.parentNode !== slot) return;
    image.remove();
    delete slot.dataset.iconKey;
  }, { once: true });
  slot.append(image);
  image.src = './icons/' + id + '.png?v=' + encodeURIComponent(iconKey);
}

function appIcon(id, className) {
  const slot = document.createElement('span');
  slot.className = 'app-icon ' + className;
  slot.setAttribute('aria-hidden', 'true');
  setAppIcon(slot, id);
  return slot;
}

function updateHarnessIcons(id) {
  const card = $('harness-grid').querySelector('[data-harness="' + id + '"]');
  if (card) {
    const chip = card.querySelector('.status-chip');
    const { tone, text } = cardStatus(cardInfo.get(id));
    chip.dataset.tone = tone;
    chip.querySelector('span').textContent = text;
    setAppIcon(card.querySelector('.card-icon'), id);
  }
  const tab = [...$('switcher').children].find(item => item.dataset.harness === id);
  if (tab) setAppIcon(tab.querySelector('.tab-icon'), id);
  if (id === harness) {
    setAppIcon($('hero-icon'), id);
    setAppIcon($('preview-icon'), id);
  }
}

function renderGrid() {
  $('harness-grid').replaceChildren(...harnesses.map(item => {
    const entry = document.createElement('li');
    const link = document.createElement('a');
    link.className = 'harness-card';
    link.href = '#/' + item.id;
    link.dataset.harness = item.id;
    link.dataset.kind = item.kind;
    const top = document.createElement('div');
    top.className = 'card-top';
    const heading = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'card-name';
    name.textContent = item.title;
    const kind = document.createElement('span');
    kind.className = 'card-kind';
    kind.textContent = t('kind.' + item.kind);
    heading.append(name, kind);
    top.append(appIcon(item.id, 'card-icon'), heading);
    const desc = document.createElement('p');
    desc.className = 'card-desc';
    desc.textContent = t('harness.' + item.id + '.desc');
    const status = document.createElement('div');
    status.className = 'card-status';
    const chip = document.createElement('span');
    chip.className = 'status-chip';
    const { tone, text } = cardStatus(cardInfo.get(item.id));
    chip.dataset.tone = tone;
    const dot = document.createElement('i');
    const label = document.createElement('span');
    label.textContent = text;
    chip.append(dot, label);
    const open = document.createElement('span');
    open.className = 'card-open';
    open.textContent = t('card.open');
    status.append(chip, open);
    if (item.kind === 'builtin') {
      const ribbon = document.createElement('span');
      ribbon.className = 'card-ribbon';
      ribbon.textContent = t('card.noPatch');
      link.append(ribbon);
    }
    link.append(top, desc, status);
    entry.append(link);
    return entry;
  }));
}

function renderSwitcher() {
  $('switcher').replaceChildren(...harnesses.map(item => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'tab';
    tab.dataset.harness = item.id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', String(item.id === harness));
    tab.disabled = busy || switching;
    const label = document.createElement('span');
    label.textContent = item.title;
    tab.append(appIcon(item.id, 'tab-icon'), label);
    return tab;
  }));
}

$('switcher').addEventListener('click', event => {
  const tab = event.target.closest('.tab');
  if (tab && !busy && !switching) location.hash = '#/' + tab.dataset.harness;
});

async function scanCards() {
  const queue = harnesses.map(item => item.id);
  const worker = async () => {
    while (queue.length) {
      const id = queue.shift();
      try {
        const response = await fetch('./api/installation?harness=' + encodeURIComponent(id));
        const data = await response.json();
        if (response.ok) cardInfo.set(id, data.installation);
      } catch {
        cardInfo.set(id, { state: 'unsupported' });
      }
      updateHarnessIcons(id);
    }
  };
  await Promise.all([worker(), worker()]);
}

/* ---------- Form helpers ---------- */
function values() {
  return {
    direction: field('direction').value,
    font: field('font').value,
    customFont: field('customFont').value.trim(),
    fontSize: Number(field('fontSize').value),
    lineHeight: Number(field('lineHeight').value),
    layout: harness === 'antigravity' ? 'original' : field('layout').value,
    width: Number(field('width').value),
  };
}

function updatePreview() {
  const draft = values();
  const themeOnly = harness === 'codex' && !installation.displaySupported;
  const nativeWidth = harness === 'antigravity';
  $('custom-row').hidden = draft.font !== 'custom';
  field('customFont').required = draft.font === 'custom';
  $('width-row').hidden = themeOnly || nativeWidth || draft.layout !== 'wide';
  $('size-value').value = draft.fontSize + ' px';
  $('height-value').value = draft.lineHeight.toFixed(2);
  $('width-value').value = draft.width + ' px';
  const preview = themeOnly ? { ...draft, direction: 'auto', layout: 'original' } : nativeWidth ? { ...draft, layout: 'original' } : draft;
  rtlEsApply(preview);
}

function setSettings(next) {
  settings = next;
  for (const key of keys) field(key).value = next[key];
  updatePreview();
}

function controls() {
  const state = installation.state;
  const available = Boolean(token);
  const verified = Boolean(installation.productVerified);
  const snippet = verified && installation.delivery === 'snippet';
  const native = verified && installation.delivery === 'native';
  const codexDisplay = harness === 'codex' && verified && installation.displaySupported;
  const kind = meta(harness)?.kind;
  const builtin = kind === 'builtin';
  const plugin = kind === 'plugin';
  const hermesDisplay = harness === 'hermes' && verified && (state === 'ready' || state === 'installed');
  // Harnesses without editable chat settings (detection only, or the app has the options itself) hide the form and preview.
  const diagnostics = kind === 'diagnostics' || builtin;
  const blocked = Boolean(installation.processes?.matched || installation.processes?.unknown);
  const matched = installation.processes?.matched ?? 0;
  const inactive = busy || switching;
  for (const tab of $('switcher').children) tab.disabled = inactive;
  form.closest('section').hidden = diagnostics;
  $('preview').hidden = diagnostics;
  $('fields').disabled = inactive || diagnostics;
  const nativeWidth = harness === 'antigravity';
  $('direction-row').hidden = harness === 'codex' && !codexDisplay;
  $('layout-row').hidden = nativeWidth || (harness === 'codex' && !codexDisplay);
  $('antigravity-width-note').hidden = !nativeWidth;
  $('process-actions').hidden = !verified || snippet || native || diagnostics || plugin;
  $('close-app').disabled = inactive || !matched;
  $('force-close').hidden = !forceAvailable || !matched;
  $('force-close').disabled = inactive || !matched;
  $('process-hint').hidden = !verified || !blocked;
  $('process-hint').textContent = matched ? t('process.hintBackground') : t('process.hintUnknown');
  $('save').hidden = !available || diagnostics;
  $('path-buttons').hidden = !available;
  $('manual').hidden = !available;
  $('candidate-row').hidden = !available || !(candidates.length > 1 || (candidates.length && !verified));
  $('install-buttons').hidden = !verified;
  $('install').hidden = snippet || kind === 'snippet' || native || diagnostics;
  $('auto-repair-row').hidden = !available || !verified || kind !== 'patch';
  $('auto-repair').disabled = inactive;
  const waiting = installation.autoRepair && blocked && (state === 'ready' || (installation.needsUpgrade && installation.backupVerified));
  const waitingNote = $('auto-repair-waiting');
  const waitingText = waiting ? t('repair.waiting') : '';
  waitingNote.hidden = !waiting;
  if (waitingNote.textContent !== waitingText) waitingNote.textContent = waitingText;
  $('builtin-card').hidden = !builtin;
  $('hermes-guide').hidden = harness !== 'hermes';
  $('web-chat').hidden = harness !== 'kimi' && harness !== 'gemini';
  $('web-chat-launch').disabled = inactive || !available;
  $('web-chat-tab').disabled = inactive || !available;
  $('web-chat-profile').disabled = inactive || !available;
  $('hermes-display').hidden = !hermesDisplay;
  $('hermes-display').disabled = inactive || !available || !hermesDisplay;
  $('workspace').toggleAttribute('data-solo', diagnostics);
  $('claude-tools').hidden = !snippet || harness !== 'claude';
  $('workbuddy-tools').hidden = harness !== 'workbuddy' || state !== 'snippet';
  $('hermes-tools').hidden = harness !== 'hermes' || !verified || !installation.snippetReady;
  $('copy-hermes').disabled = $('reset-hermes').disabled = inactive || !available;
  for (const id of ['copy-workbuddy', 'reset-workbuddy']) {
    $(id).disabled = inactive || !available;
  }
  const devTools = $('workbuddy-devtools');
  devTools.disabled = inactive || !available || typeof installation.profiling !== 'boolean';
  devTools.textContent = installation.profiling ? t('workbuddy.disable') : t('workbuddy.enable');
  $('codex-tools').hidden = harness !== 'codex';
  $('codex-display').hidden = !codexDisplay;
  $('codex-display').disabled = inactive || !available || !codexDisplay;
  $('codex-display-help').hidden = !codexDisplay;
  $('codex-compatibility').hidden = harness !== 'codex' || !verified;
  if (harness === 'codex' && verified) {
    $('codex-compatibility').textContent = codexCompatibilityMessage(installation);
  }
  $('launch').textContent = t(codexDisplay ? 'codex.display.normalLaunch' :
    (harness === 'kimi' || harness === 'gemini') ? 'webChat.openDesktop' : 'install.launch');
  $('codex-theme-form').hidden = !native;
  $('codex-theme').disabled = inactive || !available || !native;
  $('codex-theme-form').querySelector('button').disabled = inactive || !available || !native;
  $('copy-claude').disabled = inactive || !available;
  $('reset-claude').disabled = inactive || !available;
  $('scan').disabled = inactive || !available;
  $('browse').disabled = inactive || !available;
  $('candidate-list').disabled = inactive || !available;
  $('path-input').disabled = inactive || !available;
  $('path-form').querySelector('button').disabled = inactive || !available;
  const canReplace = plugin || installation.backupVerified;
  $('install').disabled = inactive || blocked || (state !== 'ready' && !(state === 'installed' && canReplace));
  $('launch').disabled = inactive || !verified;
  $('restore').hidden = state !== 'installed';
  $('restore').disabled = inactive || blocked || !canReplace;
}

function codexCompatibilityMessage(info) {
  if (info.displaySupported) return t('codex.check.ready');
  if (info.displayReason === 'renderer' && info.displayMissing?.length) {
    const missing = [...new Set(info.displayMissing.map(key =>
      t('codex.check.' + (key === 'prose' ? 'assistant' : key))))];
    return t('codex.check.renderer', { missing: missing.join(languageCode === 'fa' ? '، ' : ', ') });
  }
  if (['package', 'archive'].includes(info.displayReason)) return t('codex.check.' + info.displayReason);
  return t('codex.display.unsupported');
}

function setDiscovery(result) {
  const displayChanged = Boolean(installation.displaySupported) !== Boolean(result.installation.displaySupported);
  installation = result.installation;
  if (displayChanged && settings) updatePreview();
  $('auto-repair').checked = Boolean(installation.autoRepair);
  candidates = result.candidates ?? candidates;
  if (harness && !['pending', 'offline'].includes(installation.state)) {
    cardInfo.set(harness, installation);
    updateHarnessIcons(harness);
  }
  const state = states.includes(installation.state) ? installation.state : 'unsupported';
  const plugin = meta(harness)?.kind === 'plugin';
  $('state').dataset.state = state;
  $('state').textContent = harness === 'workbuddy' && state === 'snippet' && !installation.profiling
    ? t('workbuddy.activationNeeded')
    : state === 'unsupported' && installation.productVerified ? t('state.unsupportedVerified.label') : t('state.' + state + '.label');
  const compat = installation.reason && t('compat.' + installation.reason) !== 'compat.' + installation.reason ? t('compat.' + installation.reason) : '';
  $('detail').textContent = plugin && state === 'installed' ? t('hermes.installed')
    : plugin && state === 'ready' ? t('hermes.ready')
    : installation.state === 'installed' && !installation.backupVerified
    ? t('detail.backupMissing')
    : installation.needsUpgrade ? t('detail.needsUpgrade')
    : harness === 'kimi' && installation.reason === 'archive-protected' ? t('detail.kimiProtected')
    : harness === 'gemini' && installation.reason === 'archive-protected' ? t('detail.geminiProtected')
    : harness === 'hermes' && state === 'snippet' ? t('hermes.snippetReady')
    : harness === 'workbuddy' && state === 'snippet'
      ? installation.profiling === null ? t('workbuddy.profileUnavailable')
        : installation.profiling ? t('workbuddy.enabled') : t('workbuddy.ready')
    : compat || t('state.' + state + '.detail');
  $('detail').title = installation.detail || '';
  $('selected').hidden = !installation.productVerified;
  $('source').textContent = t('source.' + installation.source) === 'source.' + installation.source ? t('source.verified') : t('source.' + installation.source);
  $('version').textContent = installation.version ? 'v' + installation.version : '';
  $('hero-version').textContent = installation.version ? 'v' + installation.version : '';
  $('install-path').textContent = installation.exeFile || '';
  $('install').textContent = plugin ? t(installation.needsUpgrade ? 'hermes.upgrade' : 'hermes.apply')
    : installation.needsUpgrade ? t('install.upgrade') : installation.state === 'installed' ? t('install.reinstall') : t('install.apply');
  $('restore').textContent = t(plugin ? 'hermes.remove' : 'install.restore');

  if (!installation.processes?.matched) forceAvailable = false;
  const chooser = $('candidate-list');
  chooser.replaceChildren(new Option(t('install.chooseOption'), ''));
  for (const item of candidates) {
    const option = new Option(item.path + '  ·  v' + item.version, item.path);
    option.dir = 'ltr';
    chooser.add(option);
  }
  chooser.value = installation.installDir || '';
  controls();
}

const states = ['snippet', 'native', 'builtin', 'pending', 'ready', 'installed', 'missing', 'choose', 'unsupported', 'offline'];

function updatedInstallation(status) {
  setDiscovery({ installation: { ...status, source: installation.source } });
}

function notice(target, message, kind = 'success') {
  const area = $(target + '-notice');
  area.hidden = !message;
  area.dataset.kind = kind;
  area.textContent = message;
}

// Server errors are English sentences; map the known ones to translated explanations.
const errorMap = [
  [/Close the harness/, 'err.close'],
  [/Exit WorkBuddy AI completely/, 'workbuddy.exitFirst'],
  [/name of an installed/, 'err.fontName'],
  [/theme exported using Copy theme/, 'err.codexTheme'],
  [/Quit Codex from the system tray/, 'codex.display.exitFirst'],
  [/Codex stayed open after closing the private connection/, 'codex.display.stayedOpen'],
  [/Both verified Codex launch paths failed/, 'codex.display.bothFailed'],
  [/Codex closed the private connection during startup/, 'codex.display.pipeEnded'],
  [/selected Codex installation is no longer registered/, 'codex.display.storeChanged'],
  [/Codex launch alias could not be verified/, 'codex.display.aliasMissing'],
  [/Codex did not present a chat window/, 'codex.display.noWindow'],
  [/Windows could not start Codex/, 'codex.display.startFailed'],
  [/Google Chrome was not found/, 'webChat.noChrome'],
  [/selected Chrome profile could not be found/, 'webChat.noProfile'],
  [/registered Microsoft Store installation/, 'codex.display.store'],
  [/has not been verified for chat display/, 'codex.display.unsupported'],
  [/Codex display compatibility failed: archive/, 'codex.check.archive'],
  [/Codex display compatibility failed: package/, 'codex.check.package'],
  [/Codex display compatibility failed/, 'codex.display.unsupported'],
  [/absolute Windows/, 'err.absolute'],
  [/not a verified desktop harness/, 'err.notVerified'],
  [/Select and verify/, 'err.selectFirst'],
  [/does not permit/, 'compat.archive-protected'],
  [/local Hub origin/, 'compat.hub-origin'],
  [/Hub window factory/, 'compat.hub-window'],
  [/WebContents binding/, 'compat.hub-contents'],
  [/DeepSeek Desktop chat window/, 'compat.deepseek-view'],
  [/DeepSeek chat layout/, 'compat.deepseek-layout'],
  [/backup/, 'err.backup'],
];

function explain(error) {
  const message = error.message;
  if (/^hermes-(?:layout|plugin-api|plugin-conflict)$/.test(message)) return t('compat.' + message);
  const match = errorMap.find(([pattern]) => pattern.test(message));
  if (match) return t(match[1]);
  if (/EPERM|EACCES|Write access/.test(message)) return t(['qwenwork', 'accio'].includes(harness) ? 'err.adminProgramFiles' : 'err.noWrite');
  return message;
}

async function api(action, body, id = harness) {
  const options = body === undefined ? undefined : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-RTL-ES-Token': token },
    body: JSON.stringify({ harness: id, ...body }),
  };
  const response = await fetch('./api/' + action + '?harness=' + encodeURIComponent(id), options);
  const data = await response.json();
  if (action === 'codex-display' && !data.launchLog && /Both verified Codex launch paths failed|Codex closed the private connection/.test(data.error)) {
    throw new Error(t('codex.log.restart'));
  }
  if (action === 'codex-display' && data.launchLog) {
    $('codex-log-output').value = data.launchLog;
    $('codex-log').hidden = false;
    $('codex-log').open = !response.ok;
  }
  if (!response.ok) throw new Error(data.error);
  return data;
}

async function run(target, label, action) {
  if (busy || switching || !token) return;
  busy = true;
  controls();
  notice(target, label, 'pending');
  try {
    notice(target, await action());
  } catch (error) {
    notice(target, explain(error), 'error');
  } finally {
    busy = false;
    controls();
  }
}

const selectedPath = () => ({ path: installation.installDir });

function usePath(path) {
  return run('target', t('run.verifying'), async () => {
    try {
      setDiscovery(await api('select', { path }));
      $('manual').open = false;
      return '';
    } catch (error) {
      $('candidate-list').value = installation.installDir || '';
      throw error;
    }
  });
}

/* ---------- Actions ---------- */
form.addEventListener('input', updatePreview);
form.addEventListener('submit', event => {
  event.preventDefault();
  run('settings', t('run.saving'), async () => {
    const result = await api('save', { ...selectedPath(), settings: values() });
    setSettings(result.settings);
    if (harness === 'claude') return t('saved.claude');
    if (harness === 'codex') return t(installation.displaySupported ? 'codex.display.saved' : 'saved.codex');
    return result.installed ? t('saved.live') : t('saved.later');
  });
});

$('path-form').addEventListener('submit', event => {
  event.preventDefault();
  usePath($('path-input').value);
});
$('candidate-list').addEventListener('change', event => {
  if (event.target.value) usePath(event.target.value);
});
$('scan').addEventListener('click', () => run('target', t('run.scanning'), async () => {
  setDiscovery(await api('scan', {}));
  return '';
}));
$('browse').addEventListener('click', () => run('target', t('run.browsing'), async () => {
  let result;
  try {
    result = await api('browse', {});
  } catch {
    $('manual').open = true;
    throw new Error(t('err.browseFailed'));
  }
  if (!result.canceled) setDiscovery(result);
  return '';
}));

async function copySnippet(id, reset) {
  const result = await api(id + '-snippet', { ...selectedPath(), reset, ...(reset ? {} : { settings: values() }) });
  if (result.settings) setSettings(result.settings);
  $(id === 'hermes' ? 'hermes-snippet-guide' : id + '-guide').open = true;
  const fallback = $(id + '-code-fallback');
  const code = $(id + '-code');
  code.value = '';
  fallback.hidden = true;
  try {
    await navigator.clipboard.writeText(result.code);
    return t(id + (reset ? '.copiedReset' : '.copied'));
  } catch {
    code.value = result.code;
    fallback.hidden = false;
    code.focus();
    code.select();
    return t('claude.manualCopy');
  }
}

for (const id of ['claude', 'workbuddy', 'hermes']) {
  $('copy-' + id).addEventListener('click', () => {
    if (!form.reportValidity()) return;
    run('target', t('run.buildingSnippet'), () => copySnippet(id, false));
  });
  $('reset-' + id).addEventListener('click', () => run('target', t('run.buildingReset'), () => copySnippet(id, true)));
}
$('workbuddy-devtools').addEventListener('click', () => run('target', t('run.saving'), async () => {
  $('workbuddy-guide').open = true;
  const { enabled } = await api('workbuddy-devtools', { ...selectedPath(), enabled: !installation.profiling });
  setDiscovery({ installation: { ...installation, profiling: enabled } });
  return enabled ? t('workbuddy.enabled') : t('workbuddy.disabled');
}));

$('codex-theme-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  run('settings', t('run.codexTheme'), async () => {
    const output = $('codex-theme-output');
    const fallback = $('codex-theme-fallback');
    output.value = '';
    fallback.hidden = true;
    const result = await api('codex-theme', { ...selectedPath(), theme: $('codex-theme').value, settings: values() });
    setSettings(result.settings);
    const variant = t(result.variant === 'dark' ? 'codex.dark' : 'codex.light');
    try {
      await navigator.clipboard.writeText(result.code);
      return t('codex.copied', { variant });
    } catch {
      output.value = result.code;
      fallback.hidden = false;
      output.focus();
      output.select();
      return t('codex.manualCopy', { variant });
    }
  });
});

async function applyAppearance() {
  const draft = values();
  if (keys.some(key => draft[key] !== settings[key])) {
    setSettings((await api('save', { ...selectedPath(), settings: draft })).settings);
  }
  const result = await api('install', selectedPath());
  updatedInstallation(result.status);
  return result;
}

$('install').addEventListener('click', () => {
  if (!form.reportValidity()) return;
  run('target', t('run.installing'), async () => {
    const result = await applyAppearance();
    if (harness === 'hermes') return t('hermes.applied');
    return result.changed ? t('install.done') : t('install.already');
  });
});

$('hermes-display').addEventListener('click', () => {
  if (!form.reportValidity()) return;
  run('target', t('run.installing'), async () => {
    await applyAppearance();
    await api('launch', selectedPath());
    return t('hermes.display.launched');
  });
});

const openWebChat = mode => run('web', t('run.launching'), async () => {
  await api('web-chat', { profile: $('web-chat-profile').value, mode });
  return t('webChat.launched');
});
$('web-chat-launch').addEventListener('click', () => openWebChat('window'));
$('web-chat-tab').addEventListener('click', () => openWebChat('tab'));
$('web-chat-profile').addEventListener('change', updateWebProfileHint);

function updateWebProfileHint() {
  const profile = $('web-chat-profile').selectedOptions[0];
  $('web-chat-profile-hint').hidden = !profile || profile.dataset.rtlReady === 'true';
}

$('restore').addEventListener('click', () => run('target', t('run.restoring'), async () => {
  updatedInstallation((await api('restore', selectedPath())).status);
  return t(harness === 'hermes' ? 'hermes.removed' : 'install.restored');
}));

$('auto-repair').addEventListener('change', async event => {
  const enabled = event.target.checked;
  await run('target', t('run.saving'), async () => {
    setDiscovery(await api('auto-repair', { ...selectedPath(), enabled }));
    return '';
  });
  event.target.checked = Boolean(installation.autoRepair);
});

$('launch').addEventListener('click', () => run('target', t('run.launching'), async () => {
  await api('launch', selectedPath());
  return t('install.launched');
}));

$('codex-display').addEventListener('click', () => run('target', t('run.launching'), async () => {
  $('codex-log').hidden = true;
  $('codex-log-output').value = '';
  $('codex-log-status').textContent = '';
  // The Store may have switched builds while this panel was open.
  setDiscovery(await api('installation'));
  if (!installation.displaySupported) throw new Error(codexCompatibilityMessage(installation));
  const { direction, layout, width } = values();
  await api('codex-display', { ...selectedPath(), settings: { direction, layout, width } });
  return t('codex.display.launched');
}));

$('codex-log-copy').addEventListener('click', async () => {
  const output = $('codex-log-output');
  try {
    await navigator.clipboard.writeText(output.value);
    $('codex-log-status').textContent = t('codex.log.copied');
  } catch {
    output.focus();
    output.select();
    $('codex-log-status').textContent = t('codex.log.manual');
  }
});

$('close-app').addEventListener('click', () => run('target', t('run.closing'), async () => {
  const result = await api('close', { ...selectedPath(), force: false });
  forceAvailable = Boolean(result.installation.processes?.matched);
  setDiscovery(result);
  return forceAvailable ? t('process.stillRunning') : result.installation.processes?.unknown ? t('process.unknown') : t('process.closed');
}));

$('force-close').addEventListener('click', () => {
  if (!window.confirm(t('process.forceConfirm', { name: meta(harness).title }))) return;
  run('target', t('run.forceClosing'), async () => {
    const result = await api('close', { ...selectedPath(), force: true });
    setDiscovery(result);
    const { matched, unknown } = result.installation.processes;
    return matched || unknown ? t('process.forceFailed') : t('process.forceDone');
  });
});

form.addEventListener('submit', () => drafts.delete(harness));

/* ---------- Views ---------- */
function renderHarnessHeader() {
  const item = meta(harness);
  const native = harness === 'codex';
  $('workspace').toggleAttribute('data-web-chat', harness === 'kimi' || harness === 'gemini');
  if (harness === 'kimi' || harness === 'gemini') {
    $('web-chat-lead').textContent = t(harness === 'kimi' ? 'webChat.kimi' : 'webChat.gemini');
    $('web-chat-kimi-appearance').hidden = harness !== 'kimi';
    $('web-chat-gemini-appearance').hidden = harness !== 'gemini';
  }
  form.toggleAttribute('data-native', native);
  $('spacing-row').hidden = native;
  $('size-label').textContent = t(native ? 'settings.sizeNative' : 'settings.size');
  field('fontSize').min = native ? '11' : '12';
  field('fontSize').max = native ? '16' : '26';
  $('installation-title').textContent = t(['diagnostics', 'builtin'].includes(item.kind) ? 'install.statusTitle' : 'install.title', { name: item.title });
  $('hero-name').textContent = item.title;
  $('hero-kind').textContent = t('kind.' + item.kind);
  $('hero-desc').textContent = t('harness.' + harness + '.desc');
  updateHarnessIcons(harness);
  $('preview-harness').textContent = item.title;
  $('path-input').placeholder = 'D:/Apps/' + item.executable;
  for (const tab of $('switcher').children) {
    const selected = tab.dataset.harness === harness;
    tab.setAttribute('aria-selected', String(selected));
    if (selected) tab.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
}

function showHome() {
  harness = null;
  document.body.dataset.harness = 'home';
  $('home-view').hidden = false;
  $('harness-view').hidden = true;
  renderGrid();
  window.scrollTo(0, 0);
}

async function loadHarness() {
  switching = true;
  forceAvailable = false;
  candidates = [];
  renderHarnessHeader();
  $('web-chat-profile-row').hidden = true;
  $('web-chat-profile').replaceChildren();
  updateWebProfileHint();
  setDiscovery({ installation: { state: 'pending' }, candidates: [] });
  try {
    const browser = harness === 'kimi' || harness === 'gemini';
    const [data, profiles] = await Promise.all([
      api('state'),
      browser ? api('web-chat-profiles').then(result => result.profiles).catch(() => []) : [],
    ]);
    if (profiles.length) {
      const preferred = profiles.find(item => item.rtlReady && item.current) ?? profiles.find(item => item.rtlReady) ?? profiles.find(item => item.current);
      $('web-chat-profile').replaceChildren(...profiles.map(({ id, name, rtlReady }) => {
        const option = new Option(rtlReady ? t('webChat.profileWithRtl', { name }) : name, id, false, id === preferred?.id);
        option.dataset.rtlReady = String(Boolean(rtlReady));
        return option;
      }));
      $('web-chat-profile-row').hidden = false;
      updateWebProfileHint();
    }
    token = data.token;
    setSettings(data.settings);
    setDiscovery(data);
    const draft = drafts.get(harness);
    if (draft) {
      for (const key of keys) field(key).value = draft[key];
      updatePreview();
    }
    $('connection').textContent = t('header.connected');
    $('connection-wrap').dataset.state = 'on';
    $('offline').hidden = true;
  } catch {
    token = '';
    offline(true);
  } finally {
    switching = false;
    controls();
  }
}

async function openHarness(id) {
  if (harness && settings) drafts.set(harness, values());
  harness = id;
  document.body.dataset.harness = id;
  $('home-view').hidden = true;
  $('harness-view').hidden = false;
  $('manual').open = false;
  $('path-input').value = '';
  $('claude-code').value = '';
  $('claude-code-fallback').hidden = true;
  $('codex-theme').value = '';
  $('codex-theme-output').value = '';
  $('codex-theme-fallback').hidden = true;
  notice('target', '');
  notice('settings', '');
  notice('web', '');
  renderSwitcher();
  window.scrollTo(0, 0);
  await loadHarness();
}

function route() {
  if (busy || switching) {
    if (location.hash !== activeHash) location.hash = activeHash;
    return;
  }
  const match = /^#\/([a-z0-9]+)$/.exec(location.hash);
  activeHash = location.hash || '#/';
  if (match && meta(match[1])) openHarness(match[1]);
  else showHome();
}
window.addEventListener('hashchange', route);
document.addEventListener('click', event => {
  if ((busy || switching) && event.target.closest('a[href^="#/"]')) event.preventDefault();
});

function offline(reason) {
  $('connection').textContent = t('header.preview');
  $('connection-wrap').dataset.state = 'off';
  $('offline').hidden = false;
  if (reason) {
    $('offline-title').textContent = t('offline.lostTitle');
    $('offline-detail').textContent = t('offline.lostDetail');
  }
  if (harness) setDiscovery({ installation: { state: 'offline' } });
}

/* ---------- Fonts (installed for the Windows user by the server on first run) ---------- */
let fontsTimer = 0;
async function refreshFonts() {
  clearTimeout(fontsTimer);
  if (!token) return;
  const note = $('fonts-status');
  try {
    const status = await (await fetch('./api/fonts', { cache: 'no-store' })).json();
    if (status.state === 'unsupported') { note.textContent = ''; return; }
    note.textContent = status.busy ? t('fonts.installing') : status.state === 'installed' ? t('fonts.installed', { count: status.count }) : t('fonts.needed');
    $('fonts-reinstall').hidden = Boolean(status.busy);
    if (status.busy) fontsTimer = setTimeout(refreshFonts, 1500);
  } catch {
    note.textContent = t('fonts.failed');
  }
}
$('fonts-reinstall').addEventListener('click', async () => {
  if (!token) return;
  $('fonts-reinstall').hidden = true;
  $('fonts-status').textContent = t('fonts.installing');
  try {
    await fetch('./api/fonts-install', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-RTL-ES-Token': token }, body: JSON.stringify({}),
    });
  } finally {
    refreshFonts();
  }
});

/* ---------- Boot ---------- */
async function boot() {
  if (fileMode) {
    $('launch-note').hidden = false;
    $('home-view').hidden = true;
    $('connection-wrap').hidden = true;
    $('lang').hidden = true;
    return;
  }
  try {
    const response = await fetch('./api/harnesses', { cache: 'no-store' });
    if (!response.ok) throw new Error('unavailable');
    const data = await response.json();
    harnesses = data.harnesses;
    languages = data.languages;
    token = data.token;
    theme = data.preferences.theme ?? theme;
    await setLanguage(data.preferences.language);
    $('connection-wrap').dataset.state = 'on';
  } catch {
    token = '';
    await setLanguage('en');
    offline(false);
  }
  route();
  if (token) {
    refreshFonts();
    scanCards();
    async function refreshInstallation() {
      if (!token || busy || switching || refreshing || !harness || (!installation.installDir && harness !== 'codex')) return;
      refreshing = true;
      const previous = installation;
      try {
        const result = await api('installation');
        if (!busy && !switching && installation === previous) setDiscovery(result);
      } catch {
        // Keep the current view if the local panel is temporarily unavailable.
      } finally {
        refreshing = false;
      }
    }
    window.addEventListener('focus', refreshInstallation);
    setInterval(() => {
      if ((installation.autoRepair || harness === 'codex') && !document.hidden) void refreshInstallation();
    }, 20000);
  }
}

boot();
