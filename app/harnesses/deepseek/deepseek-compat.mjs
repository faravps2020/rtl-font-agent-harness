const packages = 'dsh/node_modules/@deepseek-ai/';
const frontend = packages + 'dsh-web-frontend/dist/';
const mainFile = 'lib/main.js';
const preloadFile = 'lib/preload-app.cjs';
const htmlFile = frontend + 'index.html';
const layoutAnchors = ['data-message-bubble', 'data-conversation-content', 'data-input-scroll', 'data-lexical-editor',
  '--dsh-chat-content-width', '--dsh-conversation-column-width', '--dsh-composer-card-max-width'];

function rendererFiles(archive, directory) {
  return Object.keys(archive.entry(directory)?.files ?? {}).flatMap(name => {
    const file = directory + '/' + name;
    return /\.(?:[cm]?js|css)$/.test(name) ? [file] : [];
  });
}

function discoverChatLayout(archive) {
  const missing = new Set(layoutAnchors);
  const classes = new Set();
  const mapped = new Set();
  const clientPackages = Object.keys(archive.entry(packages.slice(0, -1))?.files ?? {})
    .filter(name => /^dsh-client-ui-[\w-]+$/.test(name));
  const files = [
    ...rendererFiles(archive, frontend + 'assets'),
    ...clientPackages.flatMap(name => {
      const directory = packages + name + '/lib';
      return [...rendererFiles(archive, directory), ...rendererFiles(archive, directory + '/assets')];
    }),
  ];
  for (const file of files) {
    const content = archive.get(file)?.toString() ?? '';
    for (const anchor of missing) if (content.includes(anchor)) missing.delete(anchor);
    if (content.includes('markdown')) {
      for (const match of content.matchAll(/(?:["']markdown["']|\bmarkdown)\s*:\s*(["'`])([a-zA-Z_][\w-]{0,95})\1/g)) mapped.add(match[2]);
    }
    if (content.includes('--dsw-font-markdown-base')) {
      for (const match of content.matchAll(/\.([a-zA-Z_][\w-]{0,95})\s*\{[^{}]*?\bfont\s*:\s*var\(\s*--dsw-font-markdown-base\s*\)/g)) classes.add(match[1]);
    }
  }
  if (missing.size) return { reason: 'deepseek-layout' };
  const markdown = [...classes].filter(name => mapped.has(name) || /^_markdown_[\w-]+_\d+$/.test(name));
  return markdown.length === 1 ? { markdown: markdown[0] } : { reason: 'deepseek-markdown' };
}

export function deepSeekLegacyPatch(archive, version) {
  const html = archive.get(htmlFile)?.toString() ?? '';
  const preload = archive.get(preloadFile)?.toString() ?? '';
  const matchHtml = /^ *<!-- RTL ES V2\.1 original SHA-256: ([a-f0-9]{64}) -->\r?$/m.exec(html);
  const matchPreload = /^\/\/ RTL ES V2 original SHA-256: ([a-f0-9]{64})\r?$/m.exec(preload);
  if ((matchHtml && matchPreload) || (html.includes('RTL ES V2.') && !matchHtml) ||
      (preload.includes('RTL ES V2 original SHA-256:') && !matchPreload) || html.includes('dsh-rtl-patch-v1')) {
    throw new Error('The existing DeepSeek RTL patch must be restored with its original installer.');
  }
  const marker = matchHtml ?? matchPreload;
  return marker ? { appVersion: version, originalHash: marker[1], revision: 0, legacy: true } : null;
}

export function inspectDeepSeek(archive) {
  const source = archive.get(mainFile)?.toString() ?? '';
  const html = archive.get(htmlFile)?.toString() ?? '';
  if (!/<div\b[^>]*\bid=["']root["']/.test(html) || !/\bconst\s+SCHEME\s*=\s*(['"])dsh-app\1/.test(source) || !source.includes('://app/') ||
      !source.includes('"dsh-web-frontend", "dist"') || !source.includes('"./preload-app.cjs"')) {
    return { reason: 'deepseek-view' };
  }
  const sites = [...source.matchAll(/^([ \t]+)(?:const|let)\s+([\w$]+)\s*=\s*mainWindow\s*;\s*\r?\n\1if\s*\([^\r\n]*\2\.isDestroyed\(\)[^\r\n]*\)\s*return\s+Promise\.resolve\(\);[\s\S]{0,650}?^\1[\w$]+\.promise\s*=\s*\2\.loadURL\(\s*[\w$]+\s*\)\.catch\(/gm)];
  if (!sites.length) {
    sites.push(...source.matchAll(/^([ \t]+)next\.promise\s*=\s*(window)\.loadURL\(url\)\.catch\(/gm));
  }
  if (sites.length !== 1) return { reason: 'deepseek-view' };
  const [site, indent, windowName] = sites[0];
  const index = sites[0].index + site.lastIndexOf('\n') + 1;
  return { source, indent, index, windowName, ...discoverChatLayout(archive) };
}

export function addDeepSeekHook({ source, indent, index, windowName, markdown }) {
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const lines = [
    'try {',
    `  rtlEsAttach(${windowName}.webContents, () => "dsh-app://app", ${JSON.stringify(markdown)});`,
    '} catch (error) {',
    '  console.warn("[RTL ES] DeepSeek chat styling:", error.message);',
    '}',
  ];
  return 'import rtlEsAttach from "./rtl-es/electron-hook.cjs";' + newline +
    source.slice(0, index) + lines.map(line => indent + line + newline).join('') + source.slice(index);
}
