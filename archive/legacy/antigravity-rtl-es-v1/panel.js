'use strict';

const id = name => document.getElementById(name);
const form = id('settings-form');
const field = name => form.elements.namedItem(name);
const keys = ['direction', 'font', 'customFont', 'fontSize', 'lineHeight', 'layout', 'width'];
const openedFromDisk = location.protocol === 'file:';

const states = {
  pending: ['در حال بررسی', 'در حال تشخیص مسیر روی این دستگاه…'],
  ready: ['آمادهٔ اعمال', 'تنظیمات ذخیره‌شده روی این نسخه قابل اعمال است. ابتدا Antigravity را کامل ببند.'],
  installed: ['پچ فعال', 'پچ با اجرای عادی Antigravity فعال می‌شود.'],
  missing: ['مسیر پیدا نشد', 'فایل Antigravity.exe یا مسیر پوشهٔ نصب را وارد کن.'],
  choose: ['انتخاب مسیر', 'چند نسخه پیدا شد. نسخهٔ دلخواهت را انتخاب کن.'],
  unsupported: ['نصب در دسترس نیست', 'این نسخه برای اعمال پچ سازگار نیست.'],
  offline: ['فقط پیش‌نمایش', 'پس از اجرای پنل محلی، مسیر نصب این دستگاه بررسی می‌شود.'],
};
const sources = {
  override: 'مسیر تعیین‌شده',
  remembered: 'مسیر ذخیره‌شده',
  running: 'برنامهٔ در حال اجرا',
  registry: 'رجیستری ویندوز',
  shortcut: 'میان‌بر ویندوز',
  path: 'مسیر اجرایی ویندوز',
  standard: 'مسیر معمول ویندوز',
  manual: 'انتخاب دستی',
};
const compatibilityDetails = {
  'hub-origin': 'نشانی محلی نمای چت در این نسخه قابل تأیید نیست.',
  'hub-window': 'محل ساخت پنجرهٔ چت در این نسخه پیدا نشد.',
  'hub-contents': 'محل اتصال به نمای چت در این نسخه پیدا نشد یا چند نتیجه داشت.',
  'archive-protected': 'این نسخه تغییر بستهٔ برنامه را مجاز نمی‌کند.',
};

let installation = { state: 'pending' };
let candidates = [];
let settings = null;
let token = '';
let busy = false;
let localFonts;
let refreshing = false;

function values() {
  return {
    direction: field('direction').value,
    font: field('font').value,
    customFont: field('customFont').value.trim(),
    fontSize: Number(field('fontSize').value),
    lineHeight: Number(field('lineHeight').value),
    layout: field('layout').value,
    width: Number(field('width').value),
  };
}

function updatePreview() {
  const draft = values();
  id('custom-row').hidden = draft.font !== 'custom';
  field('customFont').required = draft.font === 'custom';
  id('width-row').hidden = draft.layout !== 'wide';
  id('size-value').value = draft.fontSize + ' px';
  id('height-value').value = draft.lineHeight.toFixed(2);
  id('width-value').value = draft.width + ' px';
  rtlEsApply(draft, localFonts?.[draft.font]);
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
  id('fields').disabled = busy;
  id('save').hidden = !available;
  id('path-buttons').hidden = !available;
  id('manual').hidden = !available;
  id('candidate-row').hidden = !available || !(candidates.length > 1 || (candidates.length && !verified));
  id('install-buttons').hidden = !verified;
  id('scan').disabled = busy || !available;
  id('browse').disabled = busy || !available;
  id('candidate-list').disabled = busy || !available;
  id('path-input').disabled = busy || !available;
  id('path-form').querySelector('button').disabled = busy || !available;
  id('install').disabled = busy || (state !== 'ready' && !(state === 'installed' && installation.backupVerified));
  id('launch').disabled = busy || !verified;
  id('restore').hidden = state !== 'installed';
  id('restore').disabled = busy || !installation.backupVerified;
}

function setDiscovery(result) {
  installation = result.installation;
  candidates = result.candidates ?? candidates;
  const [label, detail] = states[installation.state];
  id('state').dataset.state = installation.state;
  id('state').textContent = label;
  id('detail').textContent = installation.state === 'installed' && !installation.backupVerified
    ? 'فایل پشتیبان تأیید نشد. نصب مجدد و بازگردانی فعلاً غیرفعال‌اند.'
    : compatibilityDetails[installation.reason] || detail;
  id('detail').title = installation.detail || '';
  id('selected').hidden = !installation.productVerified;
  id('source').textContent = sources[installation.source] || 'مسیر تأییدشده';
  id('version').textContent = installation.version ? 'v' + installation.version : '';
  id('install-path').textContent = installation.exeFile || '';
  id('install').textContent = installation.state === 'installed' ? 'نصب مجدد پچ' : 'اعمال تنظیمات';

  const chooser = id('candidate-list');
  chooser.replaceChildren(new Option('مسیر را انتخاب کن', ''));
  for (const item of candidates) {
    const option = new Option(item.path + '  ·  v' + item.version, item.path);
    option.dir = 'ltr';
    chooser.add(option);
  }
  chooser.value = installation.installDir || '';
  controls();
}

function updatedInstallation(status) {
  setDiscovery({ installation: { ...status, source: installation.source } });
}

function notice(target, message, kind = 'success') {
  const area = id(target + '-notice');
  area.hidden = !message;
  area.dataset.kind = kind;
  area.textContent = message;
}

function explain(error) {
  const message = error.message;
  if (/Close Antigravity/.test(message)) return 'Antigravity را کاملاً ببند. اگر کنار ساعت ویندوز فعال است، از آنجا هم خارج شو.';
  if (/EPERM|EACCES|Write access/.test(message)) return 'حساب ویندوز اجازهٔ نوشتن در مسیر انتخاب‌شده را ندارد.';
  if (/name of an installed/.test(message)) return 'نام فونت نصب‌شده در ویندوز را وارد کن.';
  if (/absolute Windows/.test(message)) return 'مسیر کامل پوشه یا Antigravity.exe را وارد کن. نمونه در کادر نمایش داده شده است.';
  if (/not a verified Antigravity/.test(message)) return 'در این پوشه، فایل اجرایی و بستهٔ یک نصب معتبر Antigravity Desktop پیدا نشد.';
  if (/Select and verify/.test(message)) return 'مسیر نصب تغییر کرده است. روی «بررسی دوباره» بزن و نسخه را انتخاب کن.';
  if (/does not permit/.test(message)) return compatibilityDetails['archive-protected'];
  if (/local Hub origin/.test(message)) return compatibilityDetails['hub-origin'];
  if (/Hub window factory/.test(message)) return compatibilityDetails['hub-window'];
  if (/WebContents binding/.test(message)) return compatibilityDetails['hub-contents'];
  if (/backup/.test(message)) return 'نسخهٔ پشتیبان معتبر برای این نصب پیدا نشد.';
  return message;
}

async function api(action, body) {
  const options = body === undefined ? undefined : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-RTL-ES-Token': token },
    body: JSON.stringify(body),
  };
  const response = await fetch('./api/' + action, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

async function run(target, label, action) {
  if (busy || !token) return;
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
  return run('target', 'در حال بررسی فایل‌های Antigravity…', async () => {
    try {
      setDiscovery(await api('select', { path }));
      id('manual').open = false;
      return '';
    } catch (error) {
      id('candidate-list').value = installation.installDir || '';
      throw error;
    }
  });
}

form.addEventListener('input', updatePreview);
form.addEventListener('submit', event => {
  event.preventDefault();
  run('settings', 'در حال ذخیرهٔ تنظیمات…', async () => {
    const result = await api('save', { ...selectedPath(), settings: values() });
    setSettings(result.settings);
    return result.installed ? 'ذخیره شد. تغییرات تا چند لحظهٔ دیگر در چت باز اعمال می‌شوند.' : 'ذخیره شد. این تنظیمات پس از نصب پچ اعمال می‌شوند.';
  });
});

id('path-form').addEventListener('submit', event => {
  event.preventDefault();
  usePath(id('path-input').value);
});
id('candidate-list').addEventListener('change', event => {
  if (event.target.value) usePath(event.target.value);
});
id('scan').addEventListener('click', () => run('target', 'در حال جست‌وجوی مسیر نصب…', async () => {
  setDiscovery(await api('scan', {}));
  return '';
}));
id('browse').addEventListener('click', () => run('target', 'فایل Antigravity.exe را در پنجرهٔ ویندوز انتخاب کن.', async () => {
  let result;
  try {
    result = await api('browse', {});
  } catch {
    id('manual').open = true;
    throw new Error('انتخاب فایل انجام نشد. مسیر Antigravity.exe را در کادر وارد کن.');
  }
  if (!result.canceled) setDiscovery(result);
  return '';
}));

id('install').addEventListener('click', () => {
  if (!form.reportValidity()) return;
  run('target', 'در حال اعتبارسنجی، پشتیبان‌گیری و نصب…', async () => {
    const draft = values();
    if (keys.some(key => draft[key] !== settings[key])) {
      setSettings((await api('save', { ...selectedPath(), settings: draft })).settings);
    }
    const result = await api('install', selectedPath());
    updatedInstallation(result.status);
    return result.changed ? 'پچ نصب شد. Antigravity را با دکمهٔ اجرا یا میان‌بر همیشگی باز کن.' : 'پچ فعلی از قبل نصب شده است.';
  });
});

id('restore').addEventListener('click', () => run('target', 'در حال بازگردانی فایل اصلی…', async () => {
  updatedInstallation((await api('restore', selectedPath())).status);
  return 'فایل اصلی Antigravity بازگردانده شد.';
}));

id('launch').addEventListener('click', () => run('target', 'در حال اجرای Antigravity…', async () => {
  await api('launch', selectedPath());
  return 'دستور اجرا به ویندوز ارسال شد.';
}));

function offline(reason) {
  document.documentElement.dataset.file = '';
  id('connection').textContent = 'حالت پیش‌نمایش';
  id('offline').hidden = false;
  if (reason) {
    id('offline-title').textContent = 'ارتباط با پنل قطع است';
    id('offline-detail').textContent = 'فایل راه‌انداز را اجرا کن یا صفحهٔ بازشده از همان فایل را دوباره بارگذاری کن.';
  }
  setDiscovery({ installation: { state: 'offline' } });
}

updatePreview();
if (openedFromDisk) {
  offline(false);
  const script = document.createElement('script');
  script.src = './offline-fonts.js';
  script.addEventListener('load', () => {
    localFonts = globalThis.rtlEsOfflineFonts;
    rtlEsApply({ ...values(), font: 'vazirmatn' }, localFonts?.vazirmatn);
    updatePreview();
  });
  document.head.append(script);
} else {
  api('state').then(data => {
    token = data.token;
    setSettings(data.settings);
    setDiscovery(data);
    id('connection').textContent = 'پنل محلی فعال';
  }).catch(() => offline(true));
  window.addEventListener('focus', async () => {
    if (!token || busy || refreshing || !installation.installDir) return;
    refreshing = true;
    const previous = installation;
    try {
      const result = await api('installation');
      if (!busy && installation === previous) setDiscovery(result);
    } catch {
      // Keep the current view if the local panel is temporarily unavailable.
    } finally {
      refreshing = false;
    }
  });
}
