// ==UserScript==
// @name         Qwen Chat - Smart RTL & Vazirmatn
// @namespace    https://chat.qwen.ai/
// @version      1.0.0
// @description  راست‌چین‌سازی هوشمند، اعمال تایپوگرافی بهینه فونت وزیرمتن و ایزوله‌سازی بلوک‌های کد و فرمول در چت‌بات Qwen
// @author       Senior Frontend Engineer
// @match        https://chat.qwen.ai/*
// @icon         https://assets.alicdn.com/g/qwenweb/qwen-chat-fe/0.2.91/static/images/qwen-logo.svg
// @grant        GM_addStyle
// @run-at       document-start
// ==/UserScript==

(function () {
    'use strict';

    // -------------------------------------------------------------
    // ۱. تزریق استایل‌ها به موتور CSS (مستقل از تم لایت/دارک)
    // -------------------------------------------------------------
    const css = `
        /* بارگذاری فونت استاندارد Vazirmatn از CDN پایدار jsDelivr */
        @import url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css');

        :root {
            --fa-font-family: 'Vazirmatn', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        /* اعمال تایپوگرافی کلی بر متون فارسی پیام‌ها و سایدبار */
        [dir="rtl"],
        .user-message-content[data-is-fa="true"],
        .chat-item-title-text[data-is-fa="true"],
        .qwen-markdown-paragraph[data-is-fa="true"],
        .qwen-markdown-heading[data-is-fa="true"],
        .qwen-markdown-list-item[data-is-fa="true"],
        .message-input-textarea[dir="rtl"] {
            font-family: var(--fa-font-family) !important;
            direction: rtl !important;
            text-align: right !important;
            line-height: 1.85 !important;
            letter-spacing: normal !important;
        }

        /* مدیریت هوشمند پیام‌های کاربر */
        .chat-user-message-container {
            max-width: 100%;
        }

        .user-message-content[data-is-fa="true"] {
            text-align: right !important;
            unicode-bidi: plaintext !important;
        }

        /* هدینگ‌ها */
        .qwen-markdown-heading[data-is-fa="true"] {
            font-weight: 700 !important;
            margin-top: 1.25rem !important;
            margin-bottom: 0.75rem !important;
        }

        /* اصلاح پدینگ و مارجین لیست‌های فارسی */
        ul.qwen-markdown-list[dir="rtl"],
        ol.qwen-markdown-list[dir="rtl"] {
            padding-right: 1.5rem !important;
            padding-left: 0 !important;
            margin-right: 0 !important;
        }

        /* نقل‌قول‌ها (Blockquotes) بدون رنگ هاردکد */
        blockquote.qwen-markdown-blockquote[dir="rtl"] {
            border-right: 4px solid currentColor !important;
            border-left: none !important;
            padding-right: 1rem !important;
            padding-left: 0 !important;
            margin-right: 0 !important;
            opacity: 0.9;
        }

        /* جداول فارسی */
        .qwen-markdown-table-thead-tr-th-col[dir="rtl"],
        .qwen-markdown-table-tbody-tr-td-col[dir="rtl"] {
            text-align: right !important;
        }

        /* پلیس‌هولدر اینپوت در حالت RTL */
        .message-input-textarea[dir="rtl"]::placeholder {
            text-align: right !important;
            direction: rtl !important;
        }

        /* =========================================================
           ۲. منطقه حفاظت مطلق: بلوک‌های کد، ادیتور Monaco و فرمول‌ها
           ========================================================= */
        pre,
        code,
        .qwen-markdown-code,
        .qwen-markdown-codespan,
        .monaco-editor,
        .monaco-editor *,
        .qwen-markdown-code-body,
        .view-lines,
        .view-line {
            direction: ltr !important;
            text-align: left !important;
            unicode-bidi: isolate !important;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important;
        }

        /* کدهای درون‌خطی */
        .qwen-markdown-codespan {
            display: inline-block;
            padding: 0.1em 0.35em;
            margin: 0 0.2em;
            font-size: 0.9em;
            vertical-align: baseline;
        }

        /* فرمول‌های ریاضی KaTeX */
        .qwen-markdown-latex,
        .katex,
        .katex-display,
        .katex-html,
        math {
            direction: ltr !important;
            text-align: left !important;
            unicode-bidi: isolate !important;
        }

        .katex-display {
            text-align: center !important;
        }
    `;

    // تزریق مستقیم به موتور استایل مرورگر
    if (typeof GM_addStyle === 'function') {
        GM_addStyle(css);
    } else {
        const style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);
    }

    // -------------------------------------------------------------
    // ۳. لاجیک BiDi سریع، تشخیص زبان و صف پردازش فریم‌ها (Zero-Lag)
    // -------------------------------------------------------------
    const PERSIAN_REGEX = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;

    function hasPersian(text) {
        return PERSIAN_REGEX.test(text);
    }

    // بررسی و برچسب‌گذاری فقط برای یک بار روی هر عنصر (Guard Tag)
    function processElement(el) {
        if (!el || el.getAttribute('data-fa-done') === 'true') return;

        // از تگ‌های کد و فرمول عبور کن
        if (el.closest('.monaco-editor') || el.closest('.katex') || el.closest('pre')) {
            el.setAttribute('data-fa-done', 'true');
            return;
        }

        const content = el.textContent || '';
        if (!content.trim()) return; // اگر حین استریم هنوز متنی تولید نشده، فعلاً رد شو

        if (hasPersian(content)) {
            el.setAttribute('dir', 'rtl');
            el.setAttribute('data-is-fa', 'true');
        } else {
            el.setAttribute('dir', 'ltr');
            el.setAttribute('data-is-fa', 'false');
        }

        el.setAttribute('data-fa-done', 'true');
    }

    // صف انباشت تغییرات برای جلوگیری از افت فریم در زمان Token Streaming
    let isScheduled = false;
    const pendingNodes = new Set();

    function scheduleProcessing() {
        if (isScheduled) return;
        isScheduled = true;

        requestAnimationFrame(() => {
            pendingNodes.forEach(node => {
                if (!node.isConnected) {
                    pendingNodes.delete(node);
                    return;
                }

                // پردازش خود گره یا فرزندان معتبر آن
                const targets = node.querySelectorAll ?
                    node.querySelectorAll('.chat-item-title-text:not([data-fa-done]), .user-message-content:not([data-fa-done]), .qwen-markdown-paragraph:not([data-fa-done]), .qwen-markdown-heading:not([data-fa-done]), .qwen-markdown-list-item:not([data-fa-done])') : [];

                if (targets.length > 0) {
                    targets.forEach(processElement);
                } else {
                    processElement(node);
                }
            });

            pendingNodes.clear();
            isScheduled = false;
        });
    }

    // ناظر تغییرات DOM بهینه و متمرکز بر محتوای جدید
    const observer = new MutationObserver(mutations => {
        for (let i = 0; i < mutations.length; i++) {
            const mut = mutations[i];
            if (mut.type === 'childList') {
                for (let j = 0; j < mut.addedNodes.length; j++) {
                    const node = mut.addedNodes[j];
                    if (node.nodeType === 1) { // ELEMENT_NODE
                        pendingNodes.add(node);
                    }
                }
            } else if (mut.type === 'characterData') {
                // حین استریم توکن‌ها محتوای متنی تغییر می‌کند
                const parent = mut.target.parentElement;
                if (parent && parent.getAttribute('data-fa-done') !== 'true') {
                    pendingNodes.add(parent);
                }
            }
        }
        scheduleProcessing();
    });

    // -------------------------------------------------------------
    // ۴. مدیریت هوشمند ادیتور و فیلد ورودی متن (Composer)
    // -------------------------------------------------------------
    function handleComposerInput(e) {
        const input = e.target;
        if (!input || !input.classList.contains('message-input-textarea')) return;

        const val = input.value.trim();
        if (!val) {
            input.removeAttribute('dir');
            return;
        }

        // بررسی اولین کاراکتر باینری یا معنادار ورودی
        if (hasPersian(val.charAt(0))) {
            input.setAttribute('dir', 'rtl');
        } else {
            input.setAttribute('dir', 'ltr');
        }
    }

    // اتصال شنونده رویداد با Event Delegation برای پایداری در رندرهای ری‌اکت
    document.addEventListener('input', handleComposerInput, true);

    // شروع مشاهده زمانی که ساختار سند آماده است
    function init() {
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true
        });

        // پردازش اولیه المان‌های موجود در صفحه (مانند هیستوری نوار کناری)
        document.querySelectorAll('.chat-item-title-text, .user-message-content, .qwen-markdown-paragraph, .qwen-markdown-heading, .qwen-markdown-list-item').forEach(processElement);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();