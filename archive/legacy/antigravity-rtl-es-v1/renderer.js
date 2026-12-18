/* Runs in the local Hub's isolated renderer world. */
function rtlEsApply(settings, fontFaces = []) {
  const html = document.documentElement;
  const stateKey = Symbol.for('rtl-es-renderer');
  const state = globalThis[stateKey] ??= { fonts: new Set() };
  const chats = ':is([data-testid="conversation-view"], [data-testid="subagent-tab-conversation"], [data-testid="side-question-tab-conversation"])';
  const markdown = `${chats} :is([data-markdown-root], [data-markdown-virtualized])`;
  const bubble = '[data-testid="user-message-content"]';
  const composer = ':is([data-testid="agent-input-box"], [data-agent-composer-root])';
  const editor = `${composer} :is([data-lexical-editor], textarea[aria-multiline="true"])`;
  const blocks = 'p, h1, h2, h3, h4, h5, h6, ul, ol, li, blockquote, .markdown-alert, table, th, td';
  const groups = 'ul, ol, .markdown-alert, table, blockquote';
  const ignore = 'pre, code, kbd, samp, .code-block, .monaco-editor, .katex, .markdown-alert-title, svg, button, script, style, [role="button"], [aria-hidden="true"]';
  const targets = `${markdown} :is(${blocks}), ${bubble} [data-quotable], ${editor}, ${editor} p`;
  const directionMarker = 'data-rtl-es-dir';
  const fontMarker = 'data-rtl-es-font';
  const layoutMarker = 'data-rtl-es-layout';

  function rootValue(attribute, value) {
    if (value) html.setAttribute(attribute, value);
    else html.removeAttribute(attribute);
  }

  if (settings.font !== 'original' && (settings.font !== 'custom' || settings.customFont)) {
    const name = settings.font === 'custom' ? settings.customFont : `RTL ES ${settings.font}`;
    html.style.setProperty('--rtl-es-font', `${JSON.stringify(name)}, system-ui, sans-serif`);
    rootValue(fontMarker, settings.font);
    for (const face of fontFaces) {
      if (state.fonts.has(face.file)) continue;
      const font = new FontFace(name, Uint8Array.from(atob(face.base64), char => char.charCodeAt(0)), { weight: face.weight });
      state.fonts.add(face.file);
      document.fonts.add(font);
    }
  } else {
    rootValue(fontMarker, '');
    html.style.removeProperty('--rtl-es-font');
  }

  html.style.setProperty('--rtl-es-size', `${settings.fontSize}px`);
  html.style.setProperty('--rtl-es-leading', String(settings.lineHeight));
  html.style.setProperty('--rtl-es-width', settings.layout === 'fit' ? '100%' : `${settings.width}px`);
  rootValue(layoutMarker, settings.layout === 'original' ? '' : settings.layout);

  const directionChanged = state.direction !== settings.direction;
  state.direction = settings.direction;
  rootValue(directionMarker, settings.direction === 'original' ? '' : settings.direction);
  if (!directionChanged) return;

  state.stop?.();
  if (settings.direction === 'original') return;

  const pending = new Set();
  let frame = 0;

  function rawText(element, skipLists = false) {
    if (element instanceof HTMLTextAreaElement) return element.value;
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, node => {
      if (node.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
      if (node.matches(ignore) || (skipLists && node.matches('ol, ul'))) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_SKIP;
    });
    const parts = [];
    let length = 0;
    for (let node = walker.nextNode(); node && length < 3600; node = walker.nextNode()) {
      const piece = node.data.slice(0, 3600 - length);
      parts.push(piece);
      length += piece.length;
    }
    return parts.join(' ');
  }

  function detect(text) {
    // Inline ASCII URLs and paths do not vote for the direction of prose.
    const read = text.replace(/(?:https?:\/\/|[A-Z]:[\\/])[^\s]+/gi, '');
    let first = '';
    let rtl = 0;
    let ltr = 0;
    for (const letter of read.matchAll(/\p{L}+/gu)) {
      for (const char of letter[0]) {
        if (/\p{Script=Arabic}|\p{Script=Hebrew}|\p{Script=Syriac}|\p{Script=Thaana}/u.test(char)) {
          if (!first) first = 'rtl';
          rtl += 1;
        } else {
          if (!first) first = 'ltr';
          ltr += 1;
        }
      }
    }
    if (!first) return '';
    if (first === 'rtl') return 'rtl';
    return rtl >= 4 && rtl >= ltr * 0.7 ? 'rtl' : 'ltr';
  }

  function groupDirection(element) {
    const list = element.matches('ul, ol');
    const text = list
      ? [...element.children].filter(child => child.matches('li')).map(child => rawText(child, true)).join(' ')
      : rawText(element);
    return detect(text) || 'ltr';
  }

  function flush() {
    frame = 0;
    const directions = new Map();
    function group(element) {
      if (!directions.has(element)) directions.set(element, groupDirection(element));
      return directions.get(element);
    }
    for (const element of pending) {
      if (!element.isConnected || !element.matches(targets) || element.closest(ignore)) continue;
      let direction = settings.direction;
      if (direction === 'auto') {
        if (element.matches('li') && element.parentElement?.matches('ul, ol')) {
          direction = group(element.parentElement);
        } else if (element.matches(groups)) {
          direction = group(element);
        } else {
          const container = element.parentElement?.closest(groups);
          direction = detect(rawText(element)) || (container?.matches(targets) ? group(container) : 'ltr');
        }
      }
      if (element.getAttribute(directionMarker) !== direction) element.setAttribute(directionMarker, direction);
    }
    pending.clear();
  }

  function enqueue(node, descendants = false) {
    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    if (!element || element.closest(ignore)) return;
    const closest = element.closest(targets);
    if (closest) {
      pending.add(closest);
      for (let parent = closest.closest(groups); parent?.matches(targets); parent = parent.parentElement?.closest(groups)) {
        pending.add(parent);
        if (parent.matches('ul, ol')) {
          for (const item of parent.children) if (item.matches('li')) pending.add(item);
        } else if (parent.matches('table')) {
          for (const cell of parent.querySelectorAll('td, th')) pending.add(cell);
        }
      }
    }
    if (descendants) for (const match of element.querySelectorAll(targets)) pending.add(match);
    if (pending.size && !frame) frame = requestAnimationFrame(flush);
  }

  const observer = new MutationObserver(records => {
    for (const record of records) {
      enqueue(record.target, record.type === 'attributes');
      for (const node of record.addedNodes) enqueue(node, node.nodeType === Node.ELEMENT_NODE);
    }
  });
  observer.observe(html, {
    subtree: true, childList: true, characterData: true,
    attributes: true, attributeFilter: ['data-lexical-editor', 'data-markdown-root', 'data-markdown-virtualized', 'data-testid'],
  });
  const onInput = event => enqueue(event.target, true);
  document.addEventListener('input', onInput, true);
  enqueue(html, true);
  state.stop = () => {
    observer.disconnect();
    document.removeEventListener('input', onInput, true);
    if (frame) cancelAnimationFrame(frame);
    for (const element of document.querySelectorAll(`[${directionMarker}]:not(html)`)) {
      element.removeAttribute(directionMarker);
    }
    delete state.stop;
  };
}
