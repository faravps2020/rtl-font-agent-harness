import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { applyCodexDisplay } from './display.mjs';
import { errorFields, observeStartup } from './launch-log.mjs';

const world = 'RTL Font Agent Harness';

const pipeEnded = () => Object.assign(new Error('Codex closed the private connection during startup.'), { code: 'CODEX_PIPE_ENDED' });

export function startPipe(executable, args, cwd, log = () => {}) {
  const child = spawn(executable, ['--remote-debugging-pipe', ...args], {
    cwd, shell: false, stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe']
  });
  const stopInspecting = observeStartup(child.stderr, log);
  child.stderr?.unref?.();
  const input = child.stdio[3];
  const output = child.stdio[4];
  const pending = new Map();
  let nextId = 0;
  let remaining = '';
  let error;

  function close(reason) {
    if (error) return;
    if (reason.code === 'CODEX_PIPE_ENDED') {
      log('connection ended waitingFor=' + ([...pending.values()].map(item => item.method).join(',') || 'none'));
    }
    error = reason;
    for (const request of pending.values()) request.reject(error);
    pending.clear();
    input?.destroy();
    output?.destroy();
    child.unref();
  }

  child.once('spawn', () => log('spawn pid=' + child.pid));
  child.once('error', e => {
    log('spawn failed ' + errorFields(e));
    close(Object.assign(new Error('Windows could not start Codex (' + e.code + ').'), { code: e.code }));
  });
  child.once('exit', (code, signal) => {
    const hex = Number.isInteger(code) ? ' (0x' + (code >>> 0).toString(16).padStart(8, '0') + ')' : '';
    log('exit code=' + code + hex + ' signal=' + (signal || 'none'));
    close(pipeEnded());
  });
  function disconnected(event, cause) {
    if (error) return;
    log(event + (cause ? ' ' + errorFields(cause) : ''));
    close(pipeEnded());
  }
  input?.on('error', e => disconnected('pipe write error', e));
  output?.on('error', e => disconnected('pipe read error', e));
  output?.once('end', () => disconnected('pipe EOF'));
  output?.setEncoding('utf8');
  output?.on('data', chunk => {
    remaining += chunk;
    let end;
    while ((end = remaining.indexOf('\0')) >= 0) {
      const frame = remaining.slice(0, end);
      remaining = remaining.slice(end + 1);
      if (frame.length > 2_000_000) return close(new Error('Unexpected debug response.'));
      let message;
      try {
        message = JSON.parse(frame);
      } catch {
        return close(new Error('Invalid debug response.'));
      }
      const request = pending.get(message?.id);
      if (!request) continue;
      pending.delete(message.id);
      if (message.error) {
        log(request.method + ' protocol error code=' + (Number.isInteger(message.error.code) ? message.error.code : 'unknown'));
        request.reject(new Error(request.method + ' failed.'));
      } else request.resolve(message.result);
    }
    if (remaining.length > 2_000_000) close(new Error('Unexpected debug response.'));
  });

  async function call(method, params = {}, sessionId) {
    if (error) throw error;
    if (!input || !output) {
      log('missing pipe handles');
      throw new Error('The app did not open a private debug pipe.');
    }
    log('queued ' + method);
    const id = ++nextId;
    let timer;
    try {
      return await new Promise((resolve, reject) => {
        timer = setTimeout(() => {
          log(method + ' timeout 4500ms');
          reject(new Error(method + ' did not respond.'));
        }, 4500);
        pending.set(id, { method, resolve, reject });
        input.write(JSON.stringify({ id, method, params, sessionId }) + '\0');
      });
    } finally {
      clearTimeout(timer);
      pending.delete(id);
    }
  }

  return { child, call, stopInspecting, close: () => close(new Error('The launcher stopped.')), get failure() { return error; } };
}

function isAppPage(target) {
  if (target.type !== 'page') return false;
  try {
    const url = new URL(target.url);
    return url.protocol === 'app:' && url.hostname === '-' &&
      !url.pathname.startsWith('/application-network');
  } catch {
    return false;
  }
}

const displayScript = settings => "(() => { if (window !== top || location.protocol !== 'app:' || location.hostname !== '-' || location.pathname.startsWith('/application-network')) return false; return (" +
  applyCodexDisplay.toString() + ")(" + JSON.stringify(settings) + "); })()";

async function setDisplay(pipe, target, script) {
  const { sessionId } = await pipe.call('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  let applied = false;
  try {
    const { frameTree } = await pipe.call('Page.getFrameTree', {}, sessionId);
    if (!isAppPage({ type: 'page', url: frameTree.frame.url })) return false;
    await pipe.call('Page.enable', {}, sessionId);
    await pipe.call('Page.addScriptToEvaluateOnNewDocument', { source: script, worldName: world }, sessionId);
    const { executionContextId } = await pipe.call('Page.createIsolatedWorld', { frameId: frameTree.frame.id, worldName: world }, sessionId);
    const expression = 'new Promise(resolve => {' +
      'const apply = () => resolve(' + script + ');' +
      'if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply, { once: true }); else apply();' +
      '})';
    const { exceptionDetails, result } = await pipe.call('Runtime.evaluate', {
      expression, contextId: executionContextId, awaitPromise: true, returnByValue: true
    }, sessionId);
    if (exceptionDetails || result?.value !== true) {
      throw Object.assign(new Error('The renderer did not load the display styles.'), {
        code: exceptionDetails ? 'RENDERER_EXCEPTION' : 'DISPLAY_NOT_APPLIED'
      });
    }
    applied = true;
    return true;
  } finally {
    if (!applied) await pipe.call('Target.detachFromTarget', { sessionId }).catch(() => {});
  }
}

async function monitorDisplay(pipe, settings, onReady, log) {
  const script = displayScript(settings);
  const deadline = Date.now() + 30000;
  const attached = new Set();
  let ready = false;
  let lastAttachmentError;
  try {
    while (!pipe.failure && (ready || Date.now() < deadline)) {
      let targetInfos;
      try {
        ({ targetInfos } = await pipe.call('Target.getTargets'));
        if (!ready) log('targets=' + targetInfos.length + ' appPages=' + targetInfos.filter(isAppPage).length);
      } catch (error) {
        if (pipe.failure || Date.now() >= deadline) throw pipe.failure ?? error;
        lastAttachmentError = error;
        await delay(500);
        continue;
      }
      for (const target of targetInfos) {
        if (!isAppPage(target) || attached.has(target.targetId)) continue;
        try {
          if (!await setDisplay(pipe, target, script)) continue;
        } catch (error) {
          if (!ready && !pipe.failure) log('attachment failed ' + errorFields(error));
          lastAttachmentError = error;
          continue;
        }
        attached.add(target.targetId);
        if (!ready) onReady();
        ready = true;
      }
      const activeIds = new Set(targetInfos.map(target => target.targetId));
      for (const id of attached) {
        if (!activeIds.has(id)) attached.delete(id);
      }
      await delay(1250);
    }
    if (!ready) {
      if (!pipe.failure) log('display startup deadline reached');
      throw pipe.failure ?? lastAttachmentError ?? new Error('Codex did not present a chat window before the display launch timed out.');
    }
  } finally {
    pipe.close();
  }
}

export function launchWithDisplay(executable, directory, { direction, layout, width }, log = () => {}) {
  const pipe = startPipe(executable, [], directory, log);
  return new Promise((resolve, reject) => {
    monitorDisplay(pipe, { direction, layout, width }, () => {
      pipe.stopInspecting?.();
      resolve();
    }, log).catch(error => {
      // stderr and exit may arrive just after EOF, during the existing retry delay.
      if (pipe.stopInspecting) setTimeout(pipe.stopInspecting, 650).unref();
      reject(error);
    });
  });
}
