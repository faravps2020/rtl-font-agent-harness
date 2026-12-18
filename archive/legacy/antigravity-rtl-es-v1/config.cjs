'use strict';

const defaults = Object.freeze({
  direction: 'auto',
  font: 'vazirmatn',
  customFont: '',
  fontSize: 15,
  lineHeight: 1.85,
  layout: 'wide',
  width: 1080,
});

const fonts = Object.freeze({
  vazirmatn: [['Vazirmatn.woff2', '100 900']],
  estedad: [['Estedad.woff2', '100 900']],
  samim: [['Samim.woff2', '400'], ['Samim-Bold.woff2', '700']],
});

function normalize(input = {}) {
  if (!input || typeof input !== 'object') input = {};
  const choice = (key, values) => values.includes(input[key]) ? input[key] : defaults[key];
  const number = (key, min, max, scale = 1) => {
    const value = input[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) return defaults[key];
    return Math.round(Math.max(min, Math.min(max, value)) * scale) / scale;
  };
  const customFont = typeof input.customFont === 'string' ? input.customFont.trim() : '';
  return {
    direction: choice('direction', ['auto', 'rtl', 'ltr', 'original']),
    font: choice('font', ['original', 'custom', ...Object.keys(fonts)]),
    customFont: /^[\p{L}\p{N} _.-]{1,70}$/u.test(customFont) ? customFont : '',
    fontSize: number('fontSize', 12, 26),
    lineHeight: number('lineHeight', 1.35, 2.5, 100),
    layout: choice('layout', ['original', 'wide', 'fit']),
    width: number('width', 680, 1800),
  };
}

module.exports = { defaults, fonts, normalize };
