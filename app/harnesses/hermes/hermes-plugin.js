function hermesRtlPlugin(settings, faces, css) {
  const reply = '[data-slot="aui_assistant-message-content"] .aui-md';
  const sent = ':is([data-slot="aui_user-message-text"], [data-slot="aui_user-inline-text"])';
  const editor = '[data-slot="composer-rich-input"]';
  const blocks = 'p, h1, h2, h3, h4, h5, h6, ul, ol, li, blockquote, table, td, th';
  const targets = [reply + ' :is(' + blocks + ')', sent, editor].join(', ');

  return {
    id: 'rtl-es-hermes',
    name: 'RTL Font Agent Harness',
    description: 'Persian typography, bidirectional text and responsive conversation width.',
    register(ctx) {
      const content = css.replaceAll('__HERMES_TEXT_TARGETS__', () => targets);
      const style = document.createElement('style');
      style.dataset.rtlEsHermes = '';
      const sheet = ctx.useConstructedSheet ? new CSSStyleSheet() : null;
      if (sheet) sheet.replaceSync(content);
      else style.textContent = content;
      ctx.onDispose(() => {
        const key = Symbol.for('rtl-es-renderer');
        const state = globalThis[key];
        state?.stop?.();
        for (const entry of state?.fonts.values() ?? []) document.fonts.delete(entry.font);
        delete globalThis[key];
        for (const attr of ['dir', 'font', 'layout']) document.documentElement.removeAttribute('data-rtl-es-' + attr);
        for (const value of ['font', 'size', 'leading', 'width']) document.documentElement.style.removeProperty('--rtl-es-' + value);
        if (sheet) document.adoptedStyleSheets = document.adoptedStyleSheets.filter(candidate => candidate !== sheet);
        style.remove();
      });
      if (sheet) document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      document.head.append(style);
      rtlEsApply(settings, faces, '', { targets, attributes: ['data-slot'] });
    },
  };
}
