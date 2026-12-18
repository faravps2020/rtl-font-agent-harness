window.__ModuleLoader__.load({
  id: '@local/font-and-rtl',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const FONT_MAP = {
      'default': 'var(--dsh-font-family-text-default)',
      'vazirmatn': '"Vazirmatn", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      'shabnam': '"Shabnam", "Vazirmatn", Tahoma, sans-serif',
      'sahel': '"Sahel", "Vazirmatn", Tahoma, sans-serif',
      'samim': '"Samim", "Vazirmatn", Tahoma, sans-serif',
      'dana': '"Dana", "Vazirmatn", Tahoma, sans-serif',
      'yekan-bakh': '"Yekan Bakh", "IRANYekan", "Vazirmatn", Tahoma, sans-serif',
      'iranyekan': '"IRANYekan", "Yekan Bakh", "Vazirmatn", Tahoma, sans-serif',
      'byekan': '"B Yekan", "BYekan", "Yekan", "Vazirmatn", Tahoma, sans-serif',
      'tahoma': 'Tahoma, Arial, sans-serif',
      'segoe-ui': '"Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif',
      'inter': '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
    };

    const RTL_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

    // Inject base font-face definitions (Google Fonts for Vazirmatn)
    function ensureFontFaces() {
      if (document.getElementById('dsh-font-faces')) return;
      const link = document.createElement('link');
      link.id = 'dsh-font-faces';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;600;700&display=swap';
      document.head.appendChild(link);
    }

    // Apply selected font family to document
    function applyFont(fontKey, customVal) {
      let styleEl = document.getElementById('dsh-custom-font-style');
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'dsh-custom-font-style';
        document.head.appendChild(styleEl);
      }

      if (fontKey === 'default') {
        styleEl.textContent = '';
        return;
      }

      const fontFamily = fontKey === 'custom'
        ? (customVal || 'sans-serif')
        : (FONT_MAP[fontKey] || FONT_MAP['vazirmatn']);

      styleEl.textContent = `
        :root {
          --dsh-font-family-text-custom: ${fontFamily};
          --dsh-font-family-text: ${fontFamily} !important;
          --dsw-font-family: ${fontFamily} !important;
        }
        body, input:not([type="checkbox"]):not([type="radio"]), textarea, select, button,
        [data-composer-input], [contenteditable="true"],
        .AkCqbG_bubble, [class*="_bubble"], [class*="_body"], [class*="_root"] {
          font-family: ${fontFamily} !important;
        }
        code, pre, [data-code-block], [data-code-block-banner], .code-block, pre *, code * {
          font-family: var(--ds-font-family-code, "SF Mono", monospace) !important;
        }
      `;
    }

    // Apply RTL and direction CSS rules
    function applyRtlRules(mode) {
      let rtlStyleEl = document.getElementById('dsh-rtl-style');
      if (!rtlStyleEl) {
        rtlStyleEl = document.createElement('style');
        rtlStyleEl.id = 'dsh-rtl-style';
        document.head.appendChild(rtlStyleEl);
      }

      if (mode === 'disabled') {
        rtlStyleEl.textContent = '';
        return;
      }

      rtlStyleEl.textContent = `
        /* Auto text direction for chat bubbles, messages, and composer input / textarea */
        .AkCqbG_bubble,
        [class*="_bubble"],
        [class*="_body"] p,
        [class*="_body"] li,
        [class*="_body"] blockquote,
        [class*="_body"] h1,
        [class*="_body"] h2,
        [class*="_body"] h3,
        [class*="_body"] h4,
        [class*="_body"] h5,
        [class*="_body"] h6,
        .md-p,
        textarea,
        [data-composer-input],
        [data-composer-input] p,
        [contenteditable="true"],
        [contenteditable="true"] p {
          unicode-bidi: plaintext;
          text-align: start;
        }

        /* Elements detected as RTL */
        [dir="auto"]:dir(rtl),
        [dir="rtl"],
        [data-is-rtl="true"] {
          direction: rtl !important;
          text-align: right !important;
        }

        [dir="auto"]:dir(ltr),
        [dir="ltr"],
        [data-is-rtl="false"] {
          direction: ltr !important;
          text-align: left !important;
        }

        /* User bubble alignment when RTL */
        .AkCqbG_bubble[dir="rtl"],
        .AkCqbG_bubble[dir="auto"]:dir(rtl),
        .AkCqbG_bubble[data-is-rtl="true"],
        [class*="_bubble"][dir="rtl"],
        [class*="_bubble"][dir="auto"]:dir(rtl),
        [class*="_bubble"][data-is-rtl="true"] {
          direction: rtl !important;
          text-align: right !important;
        }

        /* Composer textarea / contenteditable alignment when RTL */
        textarea[dir="rtl"],
        textarea[dir="auto"]:dir(rtl),
        textarea[data-is-rtl="true"],
        [data-composer-input][dir="rtl"],
        [data-composer-input][dir="auto"]:dir(rtl),
        [data-composer-input][data-is-rtl="true"],
        [contenteditable="true"][dir="rtl"],
        [contenteditable="true"][dir="auto"]:dir(rtl),
        [contenteditable="true"][data-is-rtl="true"] {
          direction: rtl !important;
          text-align: right !important;
        }

        /* RTL markdown list formatting */
        ol[dir="rtl"], ul[dir="rtl"],
        [dir="auto"]:dir(rtl) ol, [dir="auto"]:dir(rtl) ul,
        [data-is-rtl="true"] ol, [data-is-rtl="true"] ul {
          padding-right: 1.5em;
          padding-left: 0;
          direction: rtl;
          text-align: right;
        }

        /* Code blocks MUST stay strictly LTR */
        pre, code, [data-code-block], [data-code-block-banner], .code-block,
        pre *, code *, [data-turn-process-inline] {
          direction: ltr !important;
          text-align: left !important;
          unicode-bidi: isolate !important;
        }
      `;
    }

    // Inspect one DOM node and apply dir="auto" + data-is-rtl
    function updateNodeDirection(el) {
      if (!el || el.nodeType !== 1) return;
      if (el.tagName === 'PRE' || el.tagName === 'CODE' || el.closest('pre') || el.closest('[data-code-block]')) {
        return;
      }

      const text = (el.value || el.innerText || el.textContent || '').trim();
      const match = text.match(/[\p{L}\p{N}]/u);
      const isRtl = match ? RTL_REGEX.test(match[0]) : false;

      if (isRtl) {
        el.setAttribute('dir', 'rtl');
        el.setAttribute('data-is-rtl', 'true');
      } else if (match) {
        el.setAttribute('dir', 'ltr');
        el.setAttribute('data-is-rtl', 'false');
      } else {
        el.setAttribute('dir', 'auto');
        el.removeAttribute('data-is-rtl');
      }

      // If this is a composer root, also update its inner block elements
      if (el.hasAttribute('data-composer-input') || el.getAttribute('contenteditable') === 'true') {
        const paragraphs = el.querySelectorAll('p');
        for (let i = 0; i < paragraphs.length; i++) {
          const p = paragraphs[i];
          const pText = (p.textContent || '').trim();
          const pMatch = pText.match(/[\p{L}\p{N}]/u);
          if (pMatch && RTL_REGEX.test(pMatch[0])) {
            p.setAttribute('dir', 'rtl');
            p.setAttribute('data-is-rtl', 'true');
          } else if (pMatch) {
            p.setAttribute('dir', 'ltr');
            p.setAttribute('data-is-rtl', 'false');
          } else if (isRtl) {
            p.setAttribute('dir', 'rtl');
            p.setAttribute('data-is-rtl', 'true');
          }
        }
      }
    }

    // Handle composer inputs specifically
    function handleComposerInput(target) {
      if (!target) return;
      const composer = target.closest('[data-composer-input], [contenteditable="true"], textarea');
      if (composer) {
        updateNodeDirection(composer);
      }
    }

    // Scan element tree for chat bubbles, messages, and composer
    function scanAndApplyDirection(root = document.body) {
      const pref = localStorage.getItem('dsh_auto_rtl_direction');
      if (pref === 'disabled') return;

      const selectors = [
        '.AkCqbG_bubble',
        '[class*="_bubble"]',
        '.md-p',
        '[class*="_body"] p',
        '[class*="_body"] li',
        '[class*="_body"] blockquote',
        '[class*="_body"] h1',
        '[class*="_body"] h2',
        '[class*="_body"] h3',
        '[class*="_body"] h4',
        '[class*="_body"] h5',
        '[class*="_body"] h6',
        'textarea',
        '[data-composer-input]',
        'div[contenteditable="true"]',
        '[role="textbox"]'
      ];

      try {
        const elements = root.querySelectorAll(selectors.join(', '));
        for (let i = 0; i < elements.length; i++) {
          updateNodeDirection(elements[i]);
        }
      } catch (e) {}
    }

    // Setup active observer and input event listeners
    function initDirectionObserver() {
      scanAndApplyDirection();

      const observer = new MutationObserver((mutations) => {
        const pref = localStorage.getItem('dsh_auto_rtl_direction');
        if (pref === 'disabled') return;

        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          if (m.type === 'childList') {
            for (let j = 0; j < m.addedNodes.length; j++) {
              const node = m.addedNodes[j];
              if (node.nodeType === 1) {
                updateNodeDirection(node);
                scanAndApplyDirection(node);
              }
            }
          } else if (m.type === 'characterData') {
            if (m.target.parentElement) {
              updateNodeDirection(m.target.parentElement);
            }
          }
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true
      });

      // Real-time input listener on chat composer & textareas
      const inputEvents = ['input', 'keyup', 'paste', 'compositionend'];
      inputEvents.forEach((eventName) => {
        document.addEventListener(eventName, (event) => {
          handleComposerInput(event.target);
        }, true);
      });
    }

    // Initial setup on module execution
    ensureFontFaces();
    const savedFont = localStorage.getItem('dsh_user_font_family') || 'default';
    const savedCustom = localStorage.getItem('dsh_user_custom_font') || '';
    applyFont(savedFont, savedCustom);
    const savedRtl = localStorage.getItem('dsh_auto_rtl_direction') || 'auto';
    applyRtlRules(savedRtl);
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initDirectionObserver);
      } else {
        initDirectionObserver();
      }
    }

    // The React Settings Item Component (Completely in English)
    function FontAndRtlSettingsRow() {
      const [font, setFont] = React.useState(() => localStorage.getItem('dsh_user_font_family') || 'default');
      const [custom, setCustom] = React.useState(() => localStorage.getItem('dsh_user_custom_font') || '');
      const [rtlMode, setRtlMode] = React.useState(() => localStorage.getItem('dsh_auto_rtl_direction') || 'auto');

      const onFontSelect = (e) => {
        const val = e.target.value;
        setFont(val);
        localStorage.setItem('dsh_user_font_family', val);
        applyFont(val, custom);
      };

      const onCustomChange = (e) => {
        const val = e.target.value;
        setCustom(val);
        localStorage.setItem('dsh_user_custom_font', val);
        if (font === 'custom') {
          applyFont('custom', val);
        }
      };

      const onRtlSelect = (e) => {
        const val = e.target.value;
        setRtlMode(val);
        localStorage.setItem('dsh_auto_rtl_direction', val);
        applyRtlRules(val);
        scanAndApplyDirection();
      };

      const groupStyle = {
        borderBottom: '0.5px solid var(--dsw-alias-border-l2)',
        flexDirection: 'column',
        gap: '14px',
        padding: '16px 0',
        display: 'flex',
      };

      const rowStyle = {
        alignItems: 'center',
        justifyContent: 'space-between',
        display: 'flex',
        gap: '16px',
        flexWrap: 'wrap',
      };

      const textColStyle = {
        flexDirection: 'column',
        gap: '4px',
        flex: '1 1 240px',
        minWidth: '200px',
        display: 'flex',
      };

      const titleStyle = {
        color: 'var(--dsw-alias-label-primary)',
        fontSize: '14px',
        fontWeight: '400',
        lineHeight: '22px',
      };

      const descStyle = {
        color: 'var(--dsw-alias-label-tertiary)',
        fontSize: '12px',
        fontWeight: '400',
        lineHeight: '18px',
      };

      const selectStyle = {
        height: '36px',
        minWidth: '240px',
        borderRadius: 'var(--dsw-radius-md, 12px)',
        backgroundColor: 'var(--dsw-alias-bg-module-platform, var(--dsw-alias-bg-layer-2, #f5f5f5))',
        color: 'var(--dsw-alias-label-primary, inherit)',
        border: '0.5px solid var(--dsw-alias-border-l4, #ccc)',
        padding: '0 12px',
        fontSize: '13px',
        outline: 'none',
        cursor: 'pointer',
      };

      const inputStyle = {
        height: '36px',
        width: '100%',
        marginTop: '8px',
        borderRadius: 'var(--dsw-radius-md, 12px)',
        backgroundColor: 'var(--dsw-alias-bg-module-platform, var(--dsw-alias-bg-layer-2, #f5f5f5))',
        color: 'var(--dsw-alias-label-primary, inherit)',
        border: '0.5px solid var(--dsw-alias-border-l4, #ccc)',
        padding: '0 12px',
        fontSize: '13px',
        outline: 'none',
        boxSizing: 'border-box',
      };

      const previewStyle = {
        marginTop: '4px',
        padding: '12px 16px',
        borderRadius: 'var(--dsw-radius-md, 12px)',
        backgroundColor: 'var(--dsw-alias-bg-module-platform, var(--dsw-alias-bg-layer-1, rgba(0,0,0,0.03)))',
        border: '0.5px dashed var(--dsw-alias-border-l2, #ddd)',
        fontSize: '13px',
        lineHeight: '22px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
      };

      return h('div', { style: groupStyle },
        // 1. Font Selection Row
        h('div', { style: rowStyle },
          h('div', { style: textColStyle },
            h('div', { style: titleStyle }, 'Font Family'),
            h('div', { style: descStyle }, 'Select font for conversation text, chat input, and application UI')
          ),
          h('div', { style: { display: 'flex', flexDirection: 'column', minWidth: '240px' } },
            h('select', {
              style: selectStyle,
              value: font,
              onChange: onFontSelect,
              'aria-label': 'Select font family',
            },
              h('option', { value: 'default' }, 'System Default'),
              h('option', { value: 'vazirmatn' }, 'Vazirmatn (Recommended)'),
              h('option', { value: 'shabnam' }, 'Shabnam'),
              h('option', { value: 'sahel' }, 'Sahel'),
              h('option', { value: 'samim' }, 'Samim'),
              h('option', { value: 'dana' }, 'Dana'),
              h('option', { value: 'yekan-bakh' }, 'Yekan Bakh'),
              h('option', { value: 'iranyekan' }, 'IRANYekan'),
              h('option', { value: 'byekan' }, 'B Yekan'),
              h('option', { value: 'tahoma' }, 'Tahoma'),
              h('option', { value: 'segoe-ui' }, 'Segoe UI'),
              h('option', { value: 'inter' }, 'Inter'),
              h('option', { value: 'custom' }, 'Custom Font...')
            ),
            font === 'custom' && h('input', {
              style: inputStyle,
              placeholder: 'e.g. "Vazirmatn", Tahoma, sans-serif',
              value: custom,
              onChange: onCustomChange,
              'aria-label': 'Custom font family name',
            })
          )
        ),

        // 2. Chat & Textarea RTL Direction Row
        h('div', { style: rowStyle },
          h('div', { style: textColStyle },
            h('div', { style: titleStyle }, 'Chat & Textarea Direction'),
            h('div', { style: descStyle }, 'Automatically detect text direction (dir=auto / RTL for Persian, LTR for English) for bubbles and composer')
          ),
          h('select', {
            style: selectStyle,
            value: rtlMode,
            onChange: onRtlSelect,
            'aria-label': 'Chat message direction mode',
          },
            h('option', { value: 'auto' }, 'Automatic (dir=auto) - Enabled'),
            h('option', { value: 'disabled' }, 'Disabled')
          )
        ),

        // 3. Live Preview Card
        h('div', { style: previewStyle },
          h('div', { style: { fontSize: '11px', color: 'var(--dsw-alias-label-tertiary)', fontWeight: '600' } }, 'Font & Direction Preview:'),
          h('div', { dir: 'auto', style: { color: 'var(--dsw-alias-label-primary)' } },
            'نمونه متن فارسی: این یک متن آزمایشی است تا ظاهر فونت انتخاب‌شده و جهت راست‌به‌چپ (RTL) در بابل‌های چت و کادر ورودی پیام بررسی شود. (۱۲۳۴۵)'
          ),
          h('div', { dir: 'ltr', style: { color: 'var(--dsw-alias-label-secondary)', fontSize: '12px' } },
            'English sample: Artificial Intelligence & Code Generation with DeepSeek Harness (0123456789).'
          )
        )
      );
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('settings.general.item', () => ctx.slots.register({
          name: 'settings.general.item',
          id: 'font-and-rtl-settings',
          order: 11.2,
        }, FontAndRtlSettingsRow));
      },
    };
  },
});
