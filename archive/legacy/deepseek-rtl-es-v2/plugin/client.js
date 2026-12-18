/**
 * @local/rtl-es-v2 — RTL-only direction manager for the DeepSeek Harness Web UI.
 *
 * Scope: text direction only. This plugin deliberately does NOT ship a
 * font map, a Google Fonts <link>, or any font-family override. Fonts stay
 * owned by the theme plugin (@deepseek-ai/dsh-client-ui-theme → textFontFamily).
 */
window.__ModuleLoader__.load({
  id: '@local/rtl-es-v2',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    // ---------------------------------------------------------------------
    // Constants
    // ---------------------------------------------------------------------

    const STORAGE_KEY = 'es_v2_rtl_mode';        // 'auto' | 'rtl' | 'ltr' | 'disabled'
    const LEGACY_KEY = 'dsh_auto_rtl_direction'; // migrated on first load
    const STYLE_ID = 'es-v2-rtl-style';

    // Strong RTL scripts: Arabic, Arabic Supplement/Extended, Persian,
    // Arabic Presentation Forms A/B.
    const STRONG_RTL = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
    // Any letter or digit — used to decide whether a node has real content.
    const HAS_CONTENT = /[\p{L}\p{N}]/u;

    // Selectors for text-bearing nodes that participate in direction logic.
    const TEXT_SELECTORS = [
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
      '[role="textbox"]',
    ].join(', ');

    // Never touch anything inside these — code must remain strictly LTR.
    const CODE_SELECTOR = 'pre, code, [data-code-block], .code-block, kbd, samp, var';

    // ---------------------------------------------------------------------
    // Settings persistence
    // ---------------------------------------------------------------------

    function readMode() {
      try {
        const v = localStorage.getItem(STORAGE_KEY);
        if (v) return v;
        const legacy = localStorage.getItem(LEGACY_KEY);
        if (legacy === 'disabled') return 'disabled';
        if (legacy === 'auto') return 'auto';
      } catch (e) {}
      return 'auto';
    }

    function writeMode(mode) {
      try {
        localStorage.setItem(STORAGE_KEY, mode);
        localStorage.removeItem(LEGACY_KEY);
      } catch (e) {}
    }

    // ---------------------------------------------------------------------
    // Stylesheet
    // ---------------------------------------------------------------------

    function styleEl() {
      let el = document.getElementById(STYLE_ID);
      if (!el) {
        el = document.createElement('style');
        el.id = STYLE_ID;
        document.head.appendChild(el);
      }
      return el;
    }

    function baseRules() {
      return `
        /* Text nodes follow their detected direction */
        ${TEXT_SELECTORS.replace(/\n/g, ' ')},
        [dir="auto"] {
          unicode-bidi: plaintext;
        }

        /* Auto-detected RTL */
        [dir="auto"]:dir(rtl),
        [dir="rtl"],
        [data-es-rtl="true"] {
          direction: rtl !important;
          text-align: right !important;
        }

        /* Auto-detected LTR */
        [dir="auto"]:dir(ltr),
        [dir="ltr"],
        [data-es-rtl="false"] {
          direction: ltr !important;
          text-align: left !important;
        }

        /* Markdown lists inside RTL content */
        [dir="rtl"] ol, [dir="rtl"] ul,
        [dir="auto"]:dir(rtl) ol, [dir="auto"]:dir(rtl) ul,
        [data-es-rtl="true"] ol, [data-es-rtl="true"] ul {
          direction: rtl;
          text-align: right;
          padding-right: 1.5em;
          padding-left: 0;
        }

        /* Markdown tables inside RTL content */
        [dir="rtl"] table, [dir="rtl"] th, [dir="rtl"] td,
        [data-es-rtl="true"] table, [data-es-rtl="true"] th, [data-es-rtl="true"] td {
          direction: rtl;
          text-align: right;
        }

        /* Code is always LTR, isolated from surrounding bidi text */
        ${CODE_SELECTOR},
        pre *, code *, [data-turn-process-inline] {
          direction: ltr !important;
          text-align: left !important;
          unicode-bidi: isolate !important;
        }
      `;
    }

    function applyMode(mode) {
      const el = styleEl();
      if (mode === 'disabled') {
        el.textContent = '';
        // Drop the attributes we own so nothing lingers.
        try {
          document.querySelectorAll('[data-es-rtl]').forEach((n) => n.removeAttribute('data-es-rtl'));
          document.querySelectorAll('[data-es-managed]').forEach((n) => {
            n.removeAttribute('data-es-managed');
            n.removeAttribute('dir');
          });
        } catch (e) {}
        return;
      }

      if (mode === 'rtl') {
        // Forced RTL for the whole app chrome + content areas.
        el.textContent = baseRules() + `
          body, #root, main, [data-app-root] {
            direction: rtl;
          }
          body [dir="auto"]:not([data-es-rtl="false"]) {
            direction: rtl;
            text-align: right;
          }
        `;
      } else if (mode === 'ltr') {
        el.textContent = baseRules() + `
          body, #root, main, [data-app-root] {
            direction: ltr;
          }
        `;
      } else {
        // 'auto' — per-node detection
        el.textContent = baseRules();
      }
    }

    // ---------------------------------------------------------------------
    // Direction detection
    // ---------------------------------------------------------------------

    function isCodeNode(el) {
      return !!(el.closest && el.closest(CODE_SELECTOR));
    }

    /** First strong-directional character in a string, or null. */
    function firstStrong(text) {
      const m = text.match(HAS_CONTENT);
      if (!m) return null;
      // Walk from the first content char to find the first strong letter.
      const start = text.search(HAS_CONTENT);
      for (let i = start; i < text.length; i++) {
        const ch = text[i];
        if (!HAS_CONTENT.test(ch)) continue;
        if (/\p{L}/u.test(ch)) {
          return STRONG_RTL.test(ch) ? 'rtl' : 'ltr';
        }
      }
      return null;
    }

    function directionOf(text) {
      if (!text) return null;
      const t = text.trim();
      if (!t) return null;
      return firstStrong(t);
    }

    function ownText(el) {
      if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') return el.value || '';
      return el.innerText || el.textContent || '';
    }

    function setDirection(el, dir) {
      el.setAttribute('data-es-managed', '');
      if (dir === 'rtl') {
        el.setAttribute('dir', 'rtl');
        el.setAttribute('data-es-rtl', 'true');
      } else if (dir === 'ltr') {
        el.setAttribute('dir', 'ltr');
        el.setAttribute('data-es-rtl', 'false');
      } else {
        el.setAttribute('dir', 'auto');
        el.removeAttribute('data-es-rtl');
      }
    }

    function updateNode(el, mode) {
      if (!el || el.nodeType !== 1) return;
      if (isCodeNode(el)) return;

      const text = ownText(el);
      const detected = directionOf(text);

      let dir;
      if (mode === 'rtl') dir = 'rtl';
      else if (mode === 'ltr') dir = 'ltr';
      else dir = detected || 'auto';

      setDirection(el, dir);

      // Composer roots: keep inner paragraphs aligned with their own content.
      if (mode === 'auto' && (el.hasAttribute('data-composer-input') || el.getAttribute('contenteditable') === 'true')) {
        const blocks = el.querySelectorAll('p, div[data-block], li');
        for (let i = 0; i < blocks.length; i++) {
          const b = blocks[i];
          if (b.querySelector('p')) continue; // only leaf blocks
          const d = directionOf(ownText(b));
          if (d) setDirection(b, d);
        }
      }
    }

    // ---------------------------------------------------------------------
    // Observer
    // ---------------------------------------------------------------------

    let observer = null;
    let scheduled = false;
    let pendingRoots = new Set();

    function scheduleScan(root) {
      pendingRoots.add(root || document.body);
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        const roots = pendingRoots;
        pendingRoots = new Set();
        const mode = readMode();
        if (mode === 'disabled') return;
        roots.forEach((r) => scan(r, mode));
      });
    }

    function scan(root, mode) {
      if (!root || root.nodeType !== 1) return;
      const nodes = root.matches && root.matches(TEXT_SELECTORS)
        ? [root, ...root.querySelectorAll(TEXT_SELECTORS)]
        : [...root.querySelectorAll(TEXT_SELECTORS)];
      for (let i = 0; i < nodes.length; i++) updateNode(nodes[i], mode);
    }

    function startObserver() {
      if (observer) return;
      const mode = readMode();
      if (mode !== 'disabled') scan(document.body, mode);

      observer = new MutationObserver((mutations) => {
        if (readMode() === 'disabled') return;
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          if (m.type === 'childList') {
            for (let j = 0; j < m.addedNodes.length; j++) {
              const node = m.addedNodes[j];
              if (node.nodeType === 1) scheduleScan(node);
            }
          } else if (m.type === 'characterData') {
            const p = m.target.parentElement;
            if (p) scheduleScan(p);
          }
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
      });

      // Live typing in the composer.
      const events = ['input', 'keyup', 'paste', 'compositionend'];
      events.forEach((name) => {
        document.addEventListener(name, (event) => {
          const mode = readMode();
          if (mode !== 'auto') return;
          const target = event.target;
          if (!target || !target.closest) return;
          const host = target.closest('[data-composer-input], [contenteditable="true"], textarea');
          if (host) updateNode(host, mode);
        }, true);
      });
    }

    // ---------------------------------------------------------------------
    // Boot
    // ---------------------------------------------------------------------

    applyMode(readMode());

    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startObserver);
      } else {
        startObserver();
      }
    }

    // ---------------------------------------------------------------------
    // Settings UI
    // ---------------------------------------------------------------------

    const MODE_OPTIONS = [
      { value: 'auto', label: 'Automatic (detect Persian / English)' },
      { value: 'rtl', label: 'Always right-to-left' },
      { value: 'ltr', label: 'Always left-to-right' },
      { value: 'disabled', label: 'Disabled' },
    ];

    function RtlSettingsRow() {
      const [mode, setMode] = React.useState(readMode);

      const onSelect = (e) => {
        const val = e.target.value;
        setMode(val);
        writeMode(val);
        applyMode(val);
        if (val !== 'disabled') scheduleScan(document.body);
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
        minWidth: '260px',
        borderRadius: 'var(--dsw-radius-md, 12px)',
        backgroundColor: 'var(--dsw-alias-bg-module-platform, var(--dsw-alias-bg-layer-2, #f5f5f5))',
        color: 'var(--dsw-alias-label-primary, inherit)',
        border: '0.5px solid var(--dsw-alias-border-l4, #ccc)',
        padding: '0 12px',
        fontSize: '13px',
        outline: 'none',
        cursor: 'pointer',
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
        h('div', { style: rowStyle },
          h('div', { style: textColStyle },
            h('div', { style: titleStyle }, 'Text Direction (RTL)'),
            h('div', { style: descStyle },
              'Controls direction for chat bubbles, markdown blocks and the composer. Code blocks always stay left-to-right. Fonts are not changed.')
          ),
          h('select', {
            style: selectStyle,
            value: mode,
            onChange: onSelect,
            'aria-label': 'Text direction mode',
          }, MODE_OPTIONS.map((o) => h('option', { key: o.value, value: o.value }, o.label)))
        ),

        h('div', { style: previewStyle },
          h('div', { style: { fontSize: '11px', color: 'var(--dsw-alias-label-tertiary)', fontWeight: '600' } }, 'Direction preview:'),
          h('div', { dir: 'auto', style: { color: 'var(--dsw-alias-label-primary)' } },
            'نمونه فارسی: این متن برای بررسی جهت راست‌به‌چپ و درست‌چین شدن جمله نمایش داده می‌شود. (۱۲۳۴۵)'
          ),
          h('div', { dir: 'ltr', style: { color: 'var(--dsw-alias-label-secondary)', fontSize: '12px' } },
            'English sample: direction detection, bidi isolation and code blocks stay LTR (0123456789).'
          )
        )
      );
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('settings.general.item', () => ctx.slots.register({
          name: 'settings.general.item',
          id: 'rtl-es-v2-settings',
          order: 11.2,
        }, RtlSettingsRow));
      },
    };
  },
});