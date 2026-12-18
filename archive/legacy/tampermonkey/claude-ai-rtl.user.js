// ==UserScript==
// @name         Claude.ai Smart RTL & Vazirmatn (Ultra-Optimized)
// @namespace    https://claude.ai/
// @version      2.1.0
// @description  راست‌چین‌سازی هوشمند، اعمال فونت وزیرمتن و تشخیص خودکار دوزبانه برای Claude بدون افت سرعت
// @author       Ersi
// @match        https://claude.ai/*
// @run-at       document-start
// @grant        GM_addStyle
// ==/UserScript==

(function () {
  'use strict';

  /* ==========================================================================
     ۱. تزریق استایل‌های پایه با موتور خالص مرورگر (بدون افت فریم و بدون مصرف CPU)
     ========================================================================== */
  const customCSS = `
    @font-face {
      font-family: 'Vazirmatn';
      src: url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Regular.woff2') format('woff2');
      font-weight: 400;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: 'Vazirmatn';
      src: url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Medium.woff2') format('woff2');
      font-weight: 500;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: 'Vazirmatn';
      src: url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Bold.woff2') format('woff2');
      font-weight: 700;
      font-style: normal;
      font-display: swap;
    }

    /* کلاس اختصاصی برای عناصر فارسی تشخیص داده‌شده */
    .fa-smart-rtl {
      direction: rtl !important;
      text-align: right !important;
      font-family: 'Vazirmatn', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      line-height: 1.85 !important;
      padding-right: 0 !important;
    }

    /* اصلاح پدینگ لیست‌ها در حالت فارسی */
    ul.fa-smart-rtl, ol.fa-smart-rtl,
    .fa-smart-rtl ul, .fa-smart-rtl ol {
      direction: rtl !important;
      text-align: right !important;
      padding-right: 1.6rem !important;
      padding-left: 0 !important;
    }

    /* استایل جداول در حالت فارسی */
    table.fa-smart-rtl {
      direction: rtl !important;
      font-family: 'Vazirmatn', sans-serif !important;
      width: 100% !important;
      border-collapse: collapse !important;
      margin: 1rem 0 !important;
    }
    table.fa-smart-rtl th,
    table.fa-smart-rtl td {
      text-align: right !important;
      padding: 8px 12px !important;
      border: 1px solid color-mix(in srgb, currentColor 18%, transparent) !important;
    }

    /* بلوک‌های کد باید تحت هر شرایطی LTR و دست‌نخورده باقی بمانند */
    pre, code, .code-block__code, pre * {
      direction: ltr !important;
      text-align: left !important;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important;
      unicode-bidi: isolate !important;
    }

    /* کدهای درون‌خطی */
    :not(pre) > code {
      direction: ltr !important;
      display: inline-block;
      vertical-align: middle;
      font-family: ui-monospace, monospace !important;
    }

    /* کادر جدید تایپ (ProseMirror) */
    .tiptap.ProseMirror {
      font-family: 'Vazirmatn', sans-serif !important;
      font-size: 0.95rem !important;
      line-height: 1.65 !important;
    }
    .tiptap.ProseMirror[dir="rtl"] {
      direction: rtl !important;
      text-align: right !important;
    }
    .tiptap.ProseMirror[dir="ltr"] {
      direction: ltr !important;
      text-align: left !important;
    }

    /* پلیس‌هولدر ورودی متناسب با جهت */
    [data-composer-placeholder].fa-rtl-placeholder {
      right: 0 !important;
      left: auto !important;
      text-align: right !important;
    }

    /* فونت برای سایدبار و عناوین چت */
    .dframe-sidebar [data-row-label],
    .dframe-sidebar .dframe-fade-label,
    [data-testid="chat-title-split"] {
      font-family: 'Vazirmatn', sans-serif !important;
    }
  `;

  GM_addStyle(customCSS);

  /* ==========================================================================
     ۲. موتور تشخیص زبان فارسی (BiDi) - سریع و بهینه با Regex
     ========================================================================== */
  // بررسی بازه کاراکترهای عربی/فارسی
  const PERSIAN_REGEX = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

  // بررسی فقط ۸۰ کاراکتر اول برای کاهش فشار پردازش به صفر
  function isPersian(text) {
    if (!text) return false;
    return PERSIAN_REGEX.test(text.slice(0, 80));
  }

  /* ==========================================================================
     ۳. مدیریت ادیتور تایپ (Event Delegation بدون تاخیر)
     ========================================================================== */
  document.addEventListener('input', (e) => {
    const editor = e.target.closest?.('.tiptap.ProseMirror, [contenteditable="true"]');
    if (!editor) return;

    const text = editor.innerText.trim();
    const placeholder = document.querySelector('[data-composer-placeholder]');

    if (!text) {
      editor.removeAttribute('dir');
      if (placeholder) placeholder.classList.remove('fa-rtl-placeholder');
      return;
    }

    const dir = isPersian(text) ? 'rtl' : 'ltr';
    if (editor.getAttribute('dir') !== dir) {
      editor.setAttribute('dir', dir);
      if (placeholder) {
        placeholder.classList.toggle('fa-rtl-placeholder', dir === 'rtl');
      }
    }
  }, { passive: true });

  /* ==========================================================================
     ۴. پردازش هوشمند پیام‌ها با ساختار Batching (ضد لگ در چت‌های طولانی)
     ========================================================================== */
  let isScheduled = false;
  const nodesToProcess = new Set();

  function processPendingNodes() {
    nodesToProcess.forEach((node) => {
      // اگر نود از صفحه پاک شده یا قبلاً پردازش شده، رد شو
      if (!node.isConnected || node.dataset.faDone) return;

      const text = node.textContent?.trim();
      if (text && isPersian(text)) {
        node.classList.add('fa-smart-rtl');
      }
      // نشانه گذاری برای اینکه این نود هرگز دوباره چک نشود (جلوگیری از CPU Thrashing)
      node.dataset.faDone = '1';
    });

    nodesToProcess.clear();
    isScheduled = false;
  }

  // ثبت در صف بعدی فریم رندر مرورگر (جلوگیری از تداخل با استریم زنده کلود)
  function queueForProcessing(elements) {
    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      if (!el.dataset.faDone) {
        nodesToProcess.add(el);
      }
    }

    if (!isScheduled && nodesToProcess.size > 0) {
      isScheduled = true;
      requestAnimationFrame(processPendingNodes);
    }
  }

  /* ==========================================================================
     ۵. ناظر هوشمند رخدادهای صفحه (Targeted MutationObserver)
     ========================================================================== */
  const observer = new MutationObserver((mutations) => {
    for (let i = 0; i < mutations.length; i++) {
      const added = mutations[i].addedNodes;
      for (let j = 0; j < added.length; j++) {
        const node = added[j];
        if (node.nodeType !== Node.ELEMENT_NODE) continue;

        // سلکتورهای محدود و کامپکت متناسب با DOM جدید کلود (بدون شخم زدن کل صفحه)
        const targets = node.matches?.('p, h1, h2, h3, h4, li, table, [data-row-label]')
          ? [node]
          : node.querySelectorAll?.('.standard-markdown p, .standard-markdown li, .standard-markdown h1, .standard-markdown h2, .standard-markdown h3, [data-testid="user-message"] p, table, .dframe-sidebar [data-row-label]');

        if (targets && targets.length > 0) {
          queueForProcessing(targets);
        }
      }
    }
  });

  // روشن شدن ناظر بعد از ساخت بدنه صفحه
  window.addEventListener('DOMContentLoaded', () => {
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    // پردازش اولیه‌ی متونی که پیش از این لود شده‌اند
    const initialElements = document.querySelectorAll('.standard-markdown p, [data-testid="user-message"] p, .dframe-sidebar [data-row-label]');
    queueForProcessing(initialElements);
  });

})();