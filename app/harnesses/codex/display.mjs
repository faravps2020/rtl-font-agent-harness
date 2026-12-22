// Serialized into the isolated world of an official Codex window.
export function applyCodexDisplay({ direction, layout, width }) {
  const styleId = 'rtl-es-codex-display';
  const marker = 'data-rtl-es-codex-dir';
  const thread = '[data-thread-find-target="conversation"]';
  const rows = ':is([data-transcript-key], [data-transcript-keys], [data-turn-key])';
  const composer = '[data-codex-composer-root]:not([data-dot-composer="true"])';
  const pane = ':is([data-app-shell-main-pane], [class~="@container/app-shell-main-content"])';
  const messages = ':is([data-markdown-text-style="assistant-message"], [data-orbit-message-text-part], [data-user-message-bubble], [data-message-author-role="assistant"], [data-message-author-role="user"])';
  const host = `:is(${thread} ${messages}, ${rows} ${messages}, ${rows}${messages}, ${pane} ${messages})`;
  const prose = 'p, h1, h2, h3, h4, h5, h6, ul, ol, li, blockquote, td, th, dt, dd, div[dir="auto"], span[dir="auto"]';
  const code = 'pre, code, kbd, samp, [data-markdown-copy="inline-code"]';
  const ignore = `${code}, svg, button, input, textarea, [contenteditable]:not([contenteditable="false"]), [aria-hidden="true"]`;
  const rtlLetter = /\p{Script=Arabic}|\p{Script=Hebrew}|\p{Script=Syriac}|\p{Script=Thaana}|\p{Script=Nko}/u;

  function widthRules() {
    if (layout === 'original') return '';
    const limit = layout === 'fit' ? '100%' : `min(100%, ${width}px)`;
    const cap = ':is(' + [
      'max-w-(--thread-body-max-width)',
      'max-w-(--thread-content-max-width)',
      'max-w-[var(--thread-content-max-width)]',
      'max-w-[var(--thread-content-max-width,48rem)]',
      'max-w-[var(--thread-content-responsive-max-width,var(--thread-content-max-width))]',
      'w-[min(100%,var(--thread-content-max-width))]',
      'inline-[min(100cqi,var(--thread-body-max-width))]',
      'max-w-(--composer-adjacent-max-width)'
    ].map(token => `[class~="${token}"]`).join(',') + ')';
    const anchors = `:is(${thread}, ${composer})`;
    const containers = `:is(${cap}, [class~="mx-auto"], [style*="--thread-body-max-width"], [style*="--thread-content-max-width"])`;
    return `
      ${anchors}, ${thread} ${cap}, ${composer} ${cap},
      ${cap}:has(${anchors}), ${pane} ${containers}:has(${anchors}) {
        width: ${limit} !important;
        max-width: ${limit} !important;
        inline-size: ${limit} !important;
        max-inline-size: ${limit} !important;
        min-inline-size: 0;
        margin-inline: auto !important;
        box-sizing: border-box;
      }`;
  }

  function textDirection(block) {
    let text = '';
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, node => {
      if (node.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
      if (!node.matches(ignore)) return NodeFilter.FILTER_SKIP;
      text += ' ';
      return NodeFilter.FILTER_REJECT;
    });
    for (let node = walker.nextNode(); node; node = walker.nextNode()) text += node.data;
    const words = text.replace(/(?:https?:\/\/|www\.)\S+|(?:[A-Za-z]:\\|\\\\)\S+/giu, ' ')
      .replace(/[\u200c\u200d]/g, '').match(/\p{Letter}+/gu) ?? [];
    if (!words.length) return null;
    if (direction !== 'auto') return direction;

    const rtl = words.map(word => rtlLetter.test(word[0]));
    const firstRtl = rtl.indexOf(true);
    if (firstRtl < 0) return 'ltr';
    const rtlCount = rtl.filter(Boolean).length;
    // An English product name or filename before a Persian sentence should not set the paragraph direction.
    const rtlOpening = firstRtl <= 6 && rtl[firstRtl + 1];
    return firstRtl === 0 || rtlOpening || (rtlCount >= 2 && rtlCount * 3 >= words.length) ? 'rtl' : 'ltr';
  }

  function markBlock(block) {
    if (!block.isConnected) return;
    let dir = null;
    if (block.closest(host) && !block.closest(ignore)) {
      const message = block.matches(messages);
      const plainOnly = message || block.matches('div, span');
      if ((message || block.matches(prose)) && (!plainOnly || !block.querySelector(prose))) dir = textDirection(block);
    }
    if (block.getAttribute(marker) === dir) return;
    if (dir) block.setAttribute(marker, dir);
    else block.removeAttribute(marker);
  }

  function watchMessages() {
    const blockSelector = `${messages}, ${prose}, [${marker}]`;
    const presenceAttributes = ['data-app-shell-main-pane', 'data-transcript-key', 'data-transcript-keys', 'data-turn-key',
      'data-orbit-message-text-part', 'data-user-message-bubble'];

    function collectAncestors(node, dirty) {
      const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
      if (!element || element.closest(ignore)) return;
      const message = element.closest(host);
      if (!message) return;
      for (let block = element.closest(prose); block?.closest(host); block = block.parentElement?.closest(prose)) dirty.add(block);
      for (let parent = message; parent; parent = parent.parentElement?.closest(host)) dirty.add(parent);
    }

    function collectSubtree(element, dirty) {
      if (element.nodeType !== Node.ELEMENT_NODE || element.closest(ignore)) return;
      if (element.closest(host)) {
        if (element.matches(blockSelector)) dirty.add(element);
        for (const block of element.querySelectorAll(blockSelector)) dirty.add(block);
        return;
      }
      if (element.hasAttribute(marker)) dirty.add(element);
      for (const message of element.querySelectorAll(host)) {
        dirty.add(message);
        for (const block of message.querySelectorAll(prose)) dirty.add(block);
      }
      for (const block of element.querySelectorAll(`[${marker}]`)) dirty.add(block);
    }

    const observer = new MutationObserver(records => {
      const dirty = new Set();
      for (const record of records) {
        if (record.type === 'attributes') {
          const { attributeName, oldValue, target } = record;
          if (presenceAttributes.includes(attributeName) && oldValue !== null && target.hasAttribute(attributeName)) continue;
          if (attributeName === 'dir') dirty.add(target);
          else collectSubtree(target, dirty);
        }
        collectAncestors(record.target, dirty);
        for (const node of record.addedNodes) collectSubtree(node, dirty);
      }
      // Set direction in the DOM update that mounted the row, before the next rendering pass measures it.
      for (const block of dirty) markBlock(block);
    });
    observer.observe(document.documentElement, {
      subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: true,
      attributeFilter: [...presenceAttributes, 'data-thread-find-target', 'data-markdown-text-style', 'data-message-author-role', 'dir']
    });
    const initial = new Set();
    collectSubtree(document.documentElement, initial);
    for (const block of initial) markBlock(block);
  }

  function start() {
    const existing = document.getElementById(styleId);
    if (existing) return Boolean(existing.sheet);
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = widthRules();
    if (direction !== 'original') {
      style.textContent += `
        [${marker}="rtl"] { direction: rtl !important; text-align: right !important; unicode-bidi: isolate !important; }
        [${marker}="ltr"] { direction: ltr !important; text-align: left !important; unicode-bidi: isolate !important; }
        ${host} :is(${code}) { direction: ltr !important; unicode-bidi: isolate !important; }
        ${host} pre { text-align: left !important; }`;
    }
    document.head.append(style);
    if (!style.sheet) {
      style.remove();
      return false;
    }
    if (direction !== 'original') watchMessages();
    return true;
  }

  if (document.readyState !== 'loading') return start();
  document.addEventListener('DOMContentLoaded', start, { once: true });
  return false;
}
