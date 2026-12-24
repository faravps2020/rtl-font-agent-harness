export const hubModule = 'dist/utils.js';

// The app's bootstrap and navigation can change independently of the Hub window.
// Attach to the trusted WebContents as it is created, before its first load.
export function inspectHub(archive) {
  const constants = archive.get('dist/constants.js')?.toString() ?? '';
  const languageServer = archive.get('dist/languageServer.js')?.toString() ?? '';
  const origins = [...constants.matchAll(/^\s*exports\s*\.\s*WINDOW_ORIGIN\s*=\s*(["'])(https?):\/\/127\.0\.0\.1\1\s*;/gm)];
  if (origins.length !== 1 ||
      !/\bexports\s*\.\s*getLsPort\s*=\s*[$\w]+\s*;/.test(languageServer)) {
    return { reason: 'hub-origin' };
  }

  const source = archive.get(hubModule)?.toString() ?? '';
  const factories = [...source.matchAll(/^(?:async[ \t]+)?function[ \t]+createWindow\s*\([^)]*\)\s*\{/gm)];
  if (factories.length !== 1) return { reason: 'hub-window' };

  const start = factories[0].index + factories[0][0].length;
  const remainder = source.slice(start);
  const end = remainder.search(/^\}[ \t]*\r?$/m);
  if (end < 0) return { reason: 'hub-window' };

  const body = remainder.slice(0, end);
  const bindings = [...body.matchAll(/^([ \t]+)(?:const|let)\s+([a-z_$][\w$]*)\s*=\s*getHubWebContents\s*\(\s*[a-z_$][\w$]*\s*\)\s*;[ \t]*/gim)];
  if (bindings.length !== 1) return { reason: 'hub-contents' };

  const [binding, indent, contents] = bindings[0];
  return { source, indent, contents, point: start + bindings[0].index + binding.length, protocol: origins[0][2] + ':' };
}

export function addHubHook({ source, indent, contents, point, protocol }) {
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const lines = [
    '// RTL ES: watch the Hub view without replacing app navigation.',
    'try {',
    '    if (' + contents + ') {',
    '        require("./rtl-es/electron-hook.cjs")(' + contents + ', () => require("./languageServer").getLsPort(), "", undefined, ' + JSON.stringify(protocol) + ', { harness: "antigravity" });',
    '    }',
    '} catch (error) {',
    '    console.warn("[RTL ES] Unable to initialize chat styling:", error.message);',
    '}',
  ];
  return source.slice(0, point) + lines.map(line => newline + indent + line).join('') + source.slice(point);
}
