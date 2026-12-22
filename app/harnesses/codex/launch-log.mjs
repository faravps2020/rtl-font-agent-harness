import { release } from 'node:os';

// Keep only launch metadata. Never include a command line, error message,
// protocol payload, target URL, account name or raw application output.
export function errorFields(error) {
  const fields = [];
  if (/^[A-Z][A-Z0-9_]{0,55}$/.test(error.code)) fields.push('code=' + error.code);
  if (Number.isInteger(error.code)) fields.push('code=' + error.code);
  if (Number.isInteger(error.errno)) fields.push('errno=' + error.errno);
  if (error.syscall) fields.push('syscall=' + (/^[a-zA-Z]+/.exec(error.syscall)?.[0] || 'unknown'));
  if (error.killed) fields.push('killed=true');
  return fields.join(' ') || 'no system code';
}

export function launchLog() {
  const start = performance.now();
  const lines = [`Codex display | ${new Date().toISOString()} | ${process.platform} ${release()} ${process.arch} | Node ${process.version}`];
  let done = false;
  function log(message) {
    if (done) return;
    if (lines.length === 100) lines.splice(12, 2, '... earlier events omitted ...');
    lines.push('+' + Math.round(performance.now() - start) + 'ms ' + message);
  }
  function finish(result) {
    log(result);
    done = true;
    return lines.join('\n');
  }
  return { log, finish };
}

// Identify a few startup diagnostics even if the child exits before
// answering the first request. Drain stderr without storing its contents.
export function observeStartup(stream, log) {
  if (!stream) return;
  const hints = new Map([
    ['pipe descriptors missing', /pipe file descriptors are not open/i],
    ['debugging disabled', /(?:remote debugging|devtools).{0,50}(?:disabled|not allowed|blocked)/i],
    ['access denied', /access (?:is )?denied|EACCES|EPERM/i],
    ['another instance', /another instance|single.instance lock|ProcessSingleton/i],
    ['invalid argument', /unknown (?:flag|option)|bad option|unrecognized (?:flag|option)/i],
    ['fatal error', /\bFATAL\b|Check failed:/i],
  ]);
  let tail = '';
  function inspect(chunk) {
    const text = tail + chunk;
    tail = text.slice(-120);
    for (const [label, pattern] of hints) {
      if (pattern.test(text)) {
        log('stderr matched: ' + label);
        hints.delete(label);
      }
    }
  }
  stream.on('error', error => log('stderr ' + errorFields(error)));
  stream.setEncoding('utf8').on('data', inspect);
  return () => {
    tail = '';
    stream.off('data', inspect);
    stream.resume();
  };
}
