import { realpath } from 'node:fs/promises';
import { createInstaller, harnesses } from './install.mjs';
import { samePath } from './discovery.mjs';
import { observeInstallationIcon } from './icons.mjs';
import { autoRepairPath, setAutoRepairPath } from './state.mjs';
import { qwenWorkCurrentInstall } from '../harnesses/qwenwork/qwenwork-compat.mjs';

export async function managedPatchPath(id) {
  if (harnesses[id].kind !== 'patch') return null;
  const dir = await autoRepairPath(id);
  if (!dir || id !== 'qwenwork') return dir;
  return await qwenWorkCurrentInstall(dir) ?? dir;
}

export async function stopManagingPatch(id, dir) {
  const managed = await managedPatchPath(id);
  if (managed && samePath(managed, dir)) await setAutoRepairPath(id, null);
}

const patchIds = Object.values(harnesses).filter(harness => harness.kind === 'patch').map(harness => harness.id);

export function createPatchMaintenance(runExclusive) {
  const observations = new Map();

  async function check(id, dir) {
    // A moved folder or redirected path needs a fresh selection in the panel.
    if (!dir || !samePath(await realpath(dir), dir)) {
      observations.delete(id);
      return;
    }
    const installer = createInstaller(dir, id);
    const fingerprint = await installer.fingerprint();
    if (!fingerprint) {
      observations.delete(id);
      return;
    }
    const last = observations.get(id);
    if (last?.fingerprint !== fingerprint || last.dir !== dir) {
      observations.set(id, { dir, fingerprint, settled: false });
      return;
    }
    if (last.settled) return;

    if (!last.repairable) {
      const status = await installer.status({ inspectExe: true });
      last.repairable = status.state === 'ready' || (status.needsUpgrade && status.backupVerified);
      if (!last.repairable) {
        last.settled = true;
        return;
      }
    }
    const processes = await installer.processes();
    if (processes.matched || processes.unknown) return;

    await runExclusive(async () => {
      const managed = await managedPatchPath(id);
      if (!managed || !samePath(managed, dir)) return;
      const result = await installer.install({ expectedFingerprint: fingerprint });
      last.settled = true;
      if (result.changed) {
        await observeInstallationIcon(result.status, harnesses[id]);
        console.log(`[RTL ES] Reapplied ${harnesses[id].title} r${result.status.installedRevision} on ${result.status.version}.`);
      }
    });
  }

  return async function maintainPatches() {
    for (const id of patchIds) {
      try {
        await check(id, await managedPatchPath(id));
      } catch (error) {
        if (error.code === 'ENOENT' || error.code === 'ENOTDIR') observations.delete(id);
        else if (observations.get(id)?.lastError !== error.message) {
          const last = observations.get(id);
          if (last) last.lastError = error.message;
          console.warn(`[RTL ES] ${harnesses[id].title} auto-reapply: ${error.message}`);
        }
      }
    }
  };
}
