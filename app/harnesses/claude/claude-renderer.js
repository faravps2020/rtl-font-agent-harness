function rtlEsClaude(settings, faces, css) {
  if (window.top !== window || location.origin !== 'https://claude.ai') {
    throw new Error('Open DevTools for the Claude conversation view, not the Desktop shell or a preview pane.');
  }
  const conversationRoute = /^\/(?:$|(?:new|chat|cowork|local_sessions|cowork_sessions|task|cic\/task|code|epitaxy|project)(?:\/|$))/;
  if (!conversationRoute.test(location.pathname)) throw new Error('Open a Claude Chat, Cowork, or Code conversation before running this snippet.');

  const pane = ':is([data-testid="chat-column"], [data-chat-column], [data-epitaxy-chat-column], .epitaxy-chat-panel, [data-epitaxy-transcript-region], [data-testid="epitaxy-virtual-transcript"])';
  const markdown = ':is(.standard-markdown, .progressive-markdown, [data-testid="assistant-message"])';
  const codeMarkdown = ':is(.epitaxy-markdown, .prose, [data-engine-markdown])';
  const prose = 'p, h1, h2, h3, h4, h5, h6, ul, ol, li, blockquote, table, th, td';
  const userBody = ':is(p, ul, ol, li, blockquote, .whitespace-pre-wrap:not(pre, code), .cds-user-message-body)';
  const user = `:is([data-testid="user-message"].whitespace-pre-wrap, [data-testid="user-message"] ${userBody}, ${pane} .cds-user-message-body)`;
  const reply = `:is(${pane} ${markdown}, ${pane} ${codeMarkdown}, [data-testid="assistant-message"]) :is(${prose}), ${pane} [data-transcript-engine-root] p[dir="auto"].whitespace-pre-wrap`;
  const composer = ':is([data-testid="code-prompt-input"], [data-testid="chat-input"], [data-cds="ChatComposerEditor"])';
  const editable = ':is(textarea, [contenteditable="true"], [contenteditable="plaintext-only"], [data-text-editor]:not([data-read-only]))';
  const editor = `:is(${composer}${editable}, ${composer} ${editable}, [data-chat-input-container] ${editable})`;
  const targets = `${reply}, ${user}, ${editor}, ${editor} :is(p, li, ul, ol, blockquote)`;
  const root = document.documentElement;
  const key = Symbol.for('rtl-es-claude');
  const rendererKey = Symbol.for('rtl-es-renderer');
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css.replaceAll('__CLAUDE_TEXT_TARGETS__', () => targets));
  globalThis[key]?.();
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];

  function deactivate() {
    const state = globalThis[rendererKey];
    state?.stop?.();
    for (const face of state?.fonts.values() ?? []) document.fonts.delete(face.font);
    delete globalThis[rendererKey];
    for (const marker of ['claude', 'dir', 'font', 'layout']) root.removeAttribute('data-rtl-es-' + marker);
    for (const property of ['font', 'size', 'leading', 'width']) root.style.removeProperty('--rtl-es-' + property);
  }

  function updateRoute() {
    const active = conversationRoute.test(location.pathname);
    if (active === root.hasAttribute('data-rtl-es-claude')) return;
    if (active) {
      rtlEsApply(settings, faces, '', { targets, attributes: ['class', 'contenteditable', 'dir',
        'aria-hidden', 'data-testid', 'data-cds', 'data-chat-column', 'data-epitaxy-chat-column',
        'data-chat-input-container', 'data-text-editor', 'data-read-only'] });
      root.setAttribute('data-rtl-es-claude', '');
    } else deactivate();
  }

  globalThis[key] = () => {
    window.navigation?.removeEventListener('navigatesuccess', updateRoute);
    window.removeEventListener('popstate', updateRoute);
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter(candidate => candidate !== sheet);
    deactivate();
    delete globalThis[key];
  };
  try {
    updateRoute();
    window.navigation?.addEventListener('navigatesuccess', updateRoute);
    window.addEventListener('popstate', updateRoute);
  } catch (error) {
    globalThis[key]();
    throw error;
  }
  return { product: 'RTL Font Agent Harness', messages: document.querySelectorAll(reply + ', ' + user).length,
    editors: document.querySelectorAll(editor).length };
}
