function rtlEsWorkBuddy(settings, faces, css) {
  if (window !== window.top || location.protocol !== 'file:' ||
      !/\/resources\/app\.asar\/renderer\/index\.html$/i.test(location.pathname) ||
      !document.getElementById('root')) {
    throw new Error('Open the main WorkBuddy AI window before running this snippet.');
  }

  const root = document.documentElement;
  const conversation = ':is(.conversation-timeline, .main-content--chat)';
  const assistant = `${conversation} :is(.cb-markdown, .cr-markdown)`;
  const user = `${conversation} :is(.cr-self-bubble:not(.cr-self-bubble--editing), [class^="_userMessageBubble_"], [class*=" _userMessageBubble_"])`;
  const body = ':is(p, h1, h2, h3, h4, h5, h6, ul, ol, li, blockquote, table, th, td)';
  const editable = ':is([data-slate-editor][contenteditable]:not([contenteditable="false"]), textarea)';
  const editor = `:is(.conversation-input-area, .wb-home-route__input, .cr-user-message-editor, .user-message-editor) .cr-input-editor-host ${editable}`;
  const titles = ':is(.workbuddy-topbar-title-area .workbuddy-topbar-title, .workbuddy-topbar-title-input, .conversation-agent-card :is([class^="_title_"], [class*=" _title_"], input))';
  const messages = `${assistant}, ${assistant} ${body}, ${user}, ${user} ${body}`;
  const editorText = `${editor}, ${editor} :is(p, [data-slate-node="element"])`;
  const targets = `${messages}, ${editorText}, ${titles}`;

  const key = Symbol.for('rtl-es-workbuddy');
  const rendererKey = Symbol.for('rtl-es-renderer');
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css.replaceAll('__WORKBUDDY_TEXT__', () => targets)
    .replaceAll('__WORKBUDDY_MESSAGES__', () => messages)
    .replaceAll('__WORKBUDDY_EDITOR__', () => editorText));
  globalThis[key]?.();
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  globalThis[key] = () => {
    const state = globalThis[rendererKey];
    state?.stop?.();
    for (const { font } of state?.fonts.values() ?? []) document.fonts.delete(font);
    delete globalThis[rendererKey];
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter(candidate => candidate !== sheet);
    for (const marker of ['workbuddy', 'dir', 'font', 'layout']) root.removeAttribute('data-rtl-es-' + marker);
    for (const property of ['font', 'size', 'leading', 'width']) root.style.removeProperty('--rtl-es-' + property);
    delete globalThis[key];
  };

  try {
    rtlEsApply(settings, faces, '', { targets, preferRtlTargets: targets,
      attributes: ['class', 'contenteditable', 'data-slate-editor', 'data-slate-node', 'aria-hidden'] });
    root.setAttribute('data-rtl-es-workbuddy', '');
  } catch (error) {
    globalThis[key]();
    throw error;
  }
  return { product: 'RTL Font Agent Harness', messages: document.querySelectorAll(messages).length,
    editors: document.querySelectorAll(editor).length };
}
