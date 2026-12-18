// ==UserScript==
// @name         DeepSeek Persian/Arabic RTL & Typography Fixer
// @namespace    https://tampermonkey.net/
// @version      1.1.0
// @description  راست‌چین‌سازی هوشمند (BiDi) و اعمال فونت استاندارد وزیرمتن در DeepSeek بدون شکست دارک‌مود و افت فریم استریم
// @author       Senior Front-End Specialist
// @match        https://chat.deepseek.com/*
// @icon         https://chat.deepseek.com/favicon.svg
// @grant        GM_addStyle
// @run-at       document-end
// ==/UserScript==

(function () {
    'use strict';

    // ۱. تزریق استایل‌های پایه‌ای، تایپوگرافی و خنثی‌سازی حاشیه‌ها (CSS Engine)
    GM_addStyle(`
        @import url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css');

        :root {
            --fa-font: 'Vazirmatn', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        /* اعمال فونت به والدها */
        body,
        .ds-markdown,
        .ds-assistant-message-main-content,
        .ds-collapsible-text,
        .c08e6e93,
        .the-header,
        textarea._27c9245 {
            font-family: var(--fa-font) !important;
            letter-spacing: normal !important;
        }

        /* --- [حل مشکل ۱: فونت هدینگ‌ها و تمام فرزندانشان] --- */
        .ds-markdown h1, .ds-markdown h1 *,
        .ds-markdown h2, .ds-markdown h2 *,
        .ds-markdown h3, .ds-markdown h3 *,
        .ds-markdown h4, .ds-markdown h4 *,
        .ds-markdown h5, .ds-markdown h5 *,
        .ds-markdown h6, .ds-markdown h6 * {
            font-family: var(--fa-font) !important;
            font-weight: 700 !important;
            line-height: 1.5 !important;
        }

        /* --- [حل مشکل ۲: فونت جدول‌ها و سلول‌های داخلی] --- */
        .ds-markdown table,
        .ds-markdown table *,
        .c03cafe9 table,
        .c03cafe9 table * {
            font-family: var(--fa-font) !important;
        }

        .ds-markdown th,
        .c03cafe9 th {
            font-weight: 700 !important;
        }

        /* قواعد متون فارسی علامت‌گذاری‌شده */
        [data-fa-dir="rtl"] {
            direction: rtl !important;
            text-align: right !important;
            unicode-bidi: plaintext !important;
        }

        /* اصلاح متون سایدبار */
        .c08e6e93[data-fa-dir="rtl"] {
            text-align: right !important;
        }

        /* تصحیح لیست‌ها در ساختار RTL */
        .ds-markdown[data-fa-dir="rtl"] ul,
        .ds-markdown[data-fa-dir="rtl"] ol,
        [data-fa-dir="rtl"] > ul,
        [data-fa-dir="rtl"] > ol {
            padding-right: 1.6em !important;
            padding-left: 0 !important;
        }

        /* چک‌لیست‌ها (Task Lists) */
        li.ds-markdown-task-list-item {
            display: flex !important;
            align-items: baseline !important;
            gap: 8px !important;
        }

        [data-fa-dir="rtl"] .ds-markdown-task-checkbox {
            margin-left: 6px !important;
            margin-right: 0 !important;
        }

        /* نقل‌قول (Blockquote) با حفظ رنگ بومی سایت */
        [data-fa-dir="rtl"] blockquote,
        blockquote[data-fa-dir="rtl"] {
            border-right: 3.5px solid currentColor !important;
            border-left: none !important;
            padding-right: 14px !important;
            padding-left: 0 !important;
            margin-right: 0 !important;
            opacity: 0.88;
        }

        /* جدول‌ها: راست‌چین‌سازی کامل ساختار، سرستون‌ها و سلول‌ها */
        .ds-markdown table,
        .c03cafe9 table {
            direction: rtl !important;
            width: 100% !important;
        }

        .ds-markdown table th,
        .ds-markdown table td,
        .c03cafe9 table th,
        .c03cafe9 table td {
            text-align: right !important;
            unicode-bidi: plaintext !important;
        }

        /* کادر ورودی پیام (Composer) */
        textarea._27c9245 {
            unicode-bidi: plaintext !important;
            line-height: 1.6 !important;
        }

        /* ۲. منطقه حفاظت‌شده: استثنای قطعی برای بلوک‌های کد و فرمول‌های ریاضی */
        pre,
        code,
        .md-code-block,
        .md-code-block *,
        .token,
        .katex,
        .katex-display,
        .katex * {
            direction: ltr !important;
            text-align: left !important;
            unicode-bidi: isolate !important;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace !important;
        }

        /* وسط‌چین ماندن فرمول‌های بلوکی */
        .katex-display {
            text-align: center !important;
        }

        /* بنر بالای کدبلاک (دکمه کپی و نوع زبان) */
        .md-code-block-banner-wrap {
            direction: ltr !important;
        }
    `);

    // ۲. تشخیص بلادرنگ متون فارسی / عربی
    const PERSIAN_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

    function isPersian(text) {
        if (!text) return false;
        return PERSIAN_REGEX.test(text.slice(0, 120));
    }

    // ۳. صف پردازش هماهنگ با رفرش‌ریت مانیتور (requestAnimationFrame)
    const pendingElements = new Set();
    let isFrameScheduled = false;

    function processQueue() {
        pendingElements.forEach(el => {
            if (!el.isConnected) {
                pendingElements.delete(el);
                return;
            }

            const content = el.innerText || el.textContent;
            if (isPersian(content)) {
                el.setAttribute('data-fa-dir', 'rtl');
            } else {
                el.setAttribute('data-fa-dir', 'ltr');
            }

            el.setAttribute('data-fa-done', 'true');
            pendingElements.delete(el);
        });

        isFrameScheduled = false;
    }

    function scheduleElement(el) {
        if (!el || el.getAttribute('data-fa-done') === 'true') return;
        pendingElements.add(el);
        if (!isFrameScheduled) {
            isFrameScheduled = true;
            window.requestAnimationFrame(processQueue);
        }
    }

    // فهرست سلکتورهای نیازمند پردازش جهت متن
    const TARGET_SELECTORS = [
        '.c08e6e93',
        '.ds-markdown-paragraph',
        '.ds-markdown h1',
        '.ds-markdown h2',
        '.ds-markdown h3',
        '.ds-markdown h4',
        '.ds-markdown blockquote',
        '.ds-markdown ul > li',
        '.ds-markdown ol > li',
        '.ds-markdown table',
        '.ds-collapsible-text',
        '.ds-assistant-message-main-content'
    ].join(',');

    // ۴. ساخت MutationObserver بهینه برای استریم کلمات
    const observer = new MutationObserver((mutations) => {
        for (let i = 0; i < mutations.length; i++) {
            const mutation = mutations[i];

            if (mutation.type === 'childList') {
                const addedNodes = mutation.addedNodes;
                for (let j = 0; j < addedNodes.length; j++) {
                    const node = addedNodes[j];
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        if (node.matches('pre, code, .md-code-block, .katex')) continue;

                        if (node.matches(TARGET_SELECTORS)) {
                            scheduleElement(node);
                        }
                        const targets = node.querySelectorAll(TARGET_SELECTORS);
                        for (let k = 0; k < targets.length; k++) {
                            scheduleElement(targets[k]);
                        }
                    }
                }
            } else if (mutation.type === 'characterData') {
                const parent = mutation.target.parentElement;
                if (parent && parent.matches(TARGET_SELECTORS) && !parent.closest('pre, code, .katex')) {
                    if (!parent.hasAttribute('data-fa-dir')) {
                        scheduleElement(parent);
                    }
                }
            }
        }
    });

    // ۵. مدیریت ورودی تایپ
    function setupComposer() {
        document.addEventListener('input', (e) => {
            if (e.target && e.target.matches('textarea._27c9245')) {
                const input = e.target;
                const value = input.value.trim();
                input.dir = isPersian(value) ? 'rtl' : 'ltr';
            }
        }, { passive: true });
    }

    // ۶. اجرای اولیه
    function init() {
        const existing = document.querySelectorAll(TARGET_SELECTORS);
        existing.forEach(scheduleElement);

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true
        });

        setupComposer();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();