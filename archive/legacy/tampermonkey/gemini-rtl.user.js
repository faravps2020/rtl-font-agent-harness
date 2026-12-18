// ==UserScript==
// @name         Gemini Persian RTL & Vazirmatn (Clean & Compact)
// @namespace    https://gemini.google.com/
// @version      2.1.0
// @description  راست‌چین هوشمند و اعمال سراسری فونت وزیرمتن در تمامی بخش‌های جمینای بدون تغییر عرض صفحه
// @match        https://gemini.google.com/*
// @grant        GM_addStyle
// @run-at       document-start
// ==/UserScript==

GM_addStyle(`
    /* --- ۱. بارگذاری فونت وزیرمتن --- */
    @font-face {
        font-family: 'Vazirmatn';
        src: url('https://raw.githubusercontent.com/rastikerdar/vazirmatn/master/fonts/webfonts/Vazirmatn-Regular.woff2') format('woff2'),
             url('https://raw.githubusercontent.com/rastikerdar/vazirmatn/master/fonts/webfonts/Vazirmatn-Regular.woff') format('woff');
        font-display: swap;
    }

    /* --- ۲. اعمال سراسری فونت وزیرمتن به تمام المان‌ها و کارت‌های داخلی پیام --- */
    body, button, input, textarea,
    .conversation-title,
    [data-path-to-node],
    .bot-name,
    .recent-chat-list-item-text,
    user-query,
    user-query *,
    model-response,
    message-content,
    /* انتخابگر فراگیر برای اجبار فونت روی استپ‌ها، عناوین و المان‌های تو در تو */
    message-content *:not(pre):not(code):not(pre *):not(code *):not(.katex):not(.katex *) {
        font-family: 'Vazirmatn', sans-serif !important;
        letter-spacing: normal !important;
    }

    /* --- ۳. راست‌چین کردن متن‌ها، عناوین و ساختار استپ‌ها --- */
    message-content,
    model-response,
    .model-response-text,
    .markdown p,
    .markdown li,
    h1, h2, h3, h4, h5, h6,
    .markdown h1, .markdown h2, .markdown h3, .markdown h4,
    [data-test-id="my-bots-section-header"],
    .query-text {
        direction: rtl !important;
        text-align: right !important;
        unicode-bidi: embed !important;
        line-height: 1.75 !important;
    }

    /* اصلاح تراز کادرهای مراحل (Steps) و ویجت‌های ساختاریافته */
    [class*="step"],
    [class*="card"],
    [class*="title"],
    [class*="container"] {
        text-align: right !important;
    }

    /* --- ۴. لیست‌ها و جداول --- */
    ul, ol, .markdown ul, .markdown ol {
        direction: rtl !important;
        text-align: right !important;
        padding-right: 28px !important;
        padding-left: 0 !important;
    }

    li, .markdown li {
        direction: rtl !important;
        text-align: right !important;
    }

    .table-content th, .table-content td {
        text-align: right !important;
        direction: rtl !important;
        font-family: 'Vazirmatn' !important;
    }

    /* --- ۵. کادر تایپ پیام --- */
    .ql-editor,
    .ql-editor p,
    rich-textarea,
    div[contenteditable="true"] {
        font-family: 'Vazirmatn', sans-serif !important;
        direction: rtl !important;
        text-align: right !important;
        line-height: 1.7 !important;
    }

    /* --- ۶. استثناها: حفظ چپ‌چین و فونت مونواسپیس برای کدها و فرمول‌ها --- */
    pre, code, .code-container, .formatted-code-block-internal-container {
        font-family: 'Roboto Mono', monospace !important;
        direction: ltr !important;
        text-align: left !important;
        font-size: 13.5px !important;
    }

    .code-block-decoration {
        direction: ltr !important;
        display: flex !important;
        justify-content: space-between !important;
        align-items: center !important;
    }

    .katex, .katex * {
        direction: ltr !important;
        font-family: 'KaTeX_Main', serif !important;
    }
`);