# Kimi Desktop (Kimi Work)

Delivery kind `diagnostics`: the panel finds Kimi, reads its version and explains why it **cannot** be patched. Nothing is written to the app and no
appearance settings are saved. Overview: [README.md](README.md). Rules: [../CONTRIBUTING-AGENTS.md](../CONTRIBUTING-AGENTS.md).

## Identity

| Field | Value |
|---|---|
| Product / registry id | Kimi Desktop by Moonshot AI (the "Work" and chat app; not Kimi Code Desktop) / `kimi` |
| Delivery kind | `diagnostics` (`diagnosticsOnly: true`; install, restore, close and save-settings all refuse) |
| Executable | `Kimi.exe` |
| Package name, entry | `kimi-desktop`, `main: out/main/index.js`; accepted versions `/^\d+\.\d+\.\d+/`. `archiveFolder: out/main/rtl-es` is reserved and unused |
| Install location (seen) | `%LOCALAPPDATA%\Programs\Kimi` (per-user installer: `Uninstall Kimi.exe`, `app-update.yml`, and a bundled `KimiShareTarget.msix`) |
| Discovery | `RTL_ES_KIMI_DIR`, remembered path, running process, registry, shortcuts, `%LOCALAPPDATA%\Programs\Kimi`, `Program Files` ([discovery.mjs](../../app/server/discovery.mjs)) |
| Fuses / ASAR integrity | `Kimi.exe` (seen 2026-11-27): EnableEmbeddedAsarIntegrityValidation = **1**, OnlyLoadAppFromAsar = **1**, RunAsNode = 1, NodeOptions env = 0, `--inspect` args = 0, GrantFileProtocolExtraPrivileges = 0. The exe also embeds SHA-256 integrity entries for `resources\app.asar`, `resources\resources\gateway.asar` and `resources\resources\runtime\npm.asar` (seen) |
| Admin rights | not applicable (nothing is written) |
| `patchRevision` / `testedVersion` | none (no revision) / `3.2.28` ([install.mjs](../../app/server/install.mjs)) |
| Installed 2026-11-27 (seen) | **3.2.28**; `status`: `state unsupported`, `delivery diagnostics`, `reason archive-protected`, detail "This executable does not permit replacing the app archive." |
| Sizes (seen) | `app.asar` 240 922 263 B (229.8 MiB, under the 256 MiB default); `Kimi.exe` 239 144 504 B |
| Build facts (seen in `out/build-manifest.json`) | `builtAt 2026-11-18T10:54:50Z`, `appFlavor stable`, `debug false`, **`obfuscated true`**; `out/main/index.js` is 11.3 MB of obfuscated code (`_0x...` identifiers); the archive contains `out/main`, `out/preload` (29 files), `out/native` and **no `out/renderer`** (so the UI is presumably loaded from a remote origin, inferred) |

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 3.2.31 | - | Separate Windows launch and Chrome web profile controls | Codex (GPT-6) | 2026-12-22 | Web tab and window use the same selected profile. The panel prefers a profile where it detects an enabled RTL AI Studio extension targeting Kimi. |
| 3.2.31 | - | Desktop diagnostics plus a Chrome chat window using RTL AI Studio | Codex (GPT-6) | 2026-12-22 | Verified the installed desktop version and the production debugging-flag restriction. The panel can launch Kimi's web chat using the selected Chrome profile. |
| 3.2.31 | - | Diagnostics and review of external runtime theming | Codex (GPT-6) | 2026-12-17 | The installed stable build gates its chat DevTools menu on development builds. The external CDP method was reviewed separately. |
| 3.2.28 | - | diagnostics only (no patch) | Codex (OpenAI Codex/ChatGPT agent, inferred from chat-history links) | 2026-11-24 | `testedVersion`. Update from 3.2.21 finished about 00:34 on 2026-11-24 (install folder time; history: exit code 0); diagnostics snapshot zip 00:39. Status `archive-protected`. Re-checked read-only 2026-11-27 by Claude: `status` gives `archive-protected`, fuses read directly from `Kimi.exe` (integrity 1, only-load-from-asar 1); `check` refuses by design |
| 3.2.21 | - | diagnostics only (no patch) | Codex (OpenAI Codex/ChatGPT agent, inferred from chat-history links) | 2026-11-23 | First version inspected (`Kimi.exe` and `resources\app.asar` read). Same protection per the history. No longer installed; not re-checked |

## How it works today

There is no hook, stylesheet or settings file for Kimi. What the code does:

- `createInstaller(dir, 'kimi')` ([install.mjs](../../app/server/install.mjs)) verifies that `Kimi.exe` is a Windows PE file and `resources\app.asar` exists, parses the archive and checks
  `package.json` (`kimi-desktop`, `out/main/index.js`, version). Then, because `diagnosticsOnly`, it answers `unsupported` with `delivery: diagnostics` and a reason:
  `archive-protected` when called with `inspectExe` (CLI and panel selection do) and the fuse scan (`embeddingDisabled()`, sentinel `dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX`,
  option index 4) says integrity validation is **on**; otherwise `kimi-renderer` ("The installed Kimi desktop build has no supported path for renderer styling.").
- Panel states (history, 2026-11-24): "path not found", "installation check failed", "version found and patch unavailable". The old ambiguous "installation unavailable" was removed.
- `/api/save` rejects Kimi ("This harness does not support appearance settings."); `install`, `restore`, `close`, `saveSettings` and `check` throw the `kimi-renderer` message.
- The Kimi Work UI has no verified native method for RTL, font or width in the installed build. In the panel, select the Chrome profile with RTL AI Studio and use **Open web chat in a Chrome window**. The current extension supports direction and font on Kimi's web chat. Its wide-layout host list does not include Kimi. Kimi Work sessions are available separately in the Windows app.

## Legacy and history

- Dream Work Theme explicitly starts a separate debugging session and applies styles to the Work and Chat renderers. It watches renderer recreation to reapply styles. Its Windows method relies on launching through Explorer and stops the old process before starting the debugging session. See the [project notes](https://github.com/xxxhh336/dream-work-theme/blob/main/README_EN.md#kimi-work-notes). The installed Kimi 3.2.31 menu handler presents DevTools on unpackaged builds. The panel currently detects the installed client and does not start a remote debugging session.

- **Timeline (history).** 2026-11-23: path found, `3.2.21` read, Kimi added "for diagnostics". The panel first said "installation unavailable" although the path and version were
  visible; the owner asked whether the app folder is sometimes empty. The update report showed the folder was replaced by the `3.2.21` to `3.2.28` update (00:34, exit code 0); no evidence
  of an empty folder. Message changed to "patch unavailable" with three distinguishable states (tested with a simulated panel).
- **Why not patchable.** Both versions run on normal Electron with ASAR integrity and only-load-from-asar enabled in the exe; the packaged build also limits devtools and debug parameters.
  Every patch this project makes rewrites the ASAR header, so the app would be expected to refuse to start; no legacy approach ever bypassed that
  ([LEGACY 5.D](../LEGACY-APPROACHES.md#d-archive-protected-asar-integrity-fuse-on)). The generic installer refuses with `archive-protected`.
  RunAsNode = 1 does not help (inferred): integrity is checked when Electron loads the archive, and editing the archive changes its hash.
- **Tooling note.** An HTTP test of the panel from a restricted session failed with `EACCES` on localhost, so the routes were exercised by calling the request handler directly;
  that test says nothing about the UI inside Kimi.
- **Other routes the history evaluated (not built in this panel):**
  - the separate browser-extension project "RTL AI Studio" for **Chat on kimi.ai** (Work and its sessions stay in the Windows app);
  - **Kimi Code Web** (`kimi web`, local, `dir="auto"`, code kept LTR) for the CLI, from [Kimi Code issue 2709](https://github.com/MoonshotAI/kimi-code/issues/2709) (CLI 0.34.0 shows
    reversed Arabic in the terminal); it does not expose Kimi Work sessions;
  - **Kimi Code Desktop** is a different product with separate font settings for interface, chat, code and terminal ([settings guide](https://www.kimi.com/code/docs/en/kimi-code-desktop/settings-and-extensions.html));
    Vazirmatn and RTL behaviour were not tested on the owner's laptop;
  - the `MoonshotAI/nano-kpu` link is hardware ("RTL" = register-transfer level) and unrelated.
- **Old techniques that could be retried if Kimi ever becomes patchable:** the generic `web-contents-created` hook used by QwenWork/AutoClaw
  ([LEGACY 5.C](../LEGACY-APPROACHES.md#c-the-anchor-moved-main-process-hook-cannot-be-placed)); Tampermonkey/Stylus-style userscripts only apply to the web app
  ([LEGACY 3.7/3.8](../LEGACY-APPROACHES.md#38-tampermonkey-userscripts)); a DevTools snippet needs DevTools, which the packaged build restricts.

## If a new version breaks it

Here "breaks" means "might finally be supported". Re-evaluate on each update:

1. `node app/server/server.mjs status --harness kimi`. If `reason` changes from `archive-protected` to `kimi-renderer`, the fuse scan found integrity validation **off**; confirm by reading the bytes
   after the sentinel (version byte, length byte, then one ASCII `0`/`1` per fuse; index 4 = integrity, index 5 = only-load-from-asar).
2. If the fuses are still on: stop. Document the version in the matrix (new row, `-` in Rev) and update `testedVersion` after reading `status`.
3. If they are off: a compat module must be written (none exists): `app/harnesses/kimi/kimi-compat.mjs` with an `inspectKimi` returning reason codes, a hook placed in
   `out/main/index.js`, a profile with selectors for the Work UI, then registry fields `kind: 'patch'`, `inspect`, `patch`, `target`, `patchRevision`, and panel strings. The main bundle is
   **obfuscated** (seen), so anchors must be string literals that survive obfuscation (event names, `web-contents-created`); the UI is probably remote (no `out/renderer`), so
   `trustedUrl()` in [electron-hook.cjs](../../app/inject/electron-hook.cjs) would need a new, narrowly pinned remote-origin rule (security review needed).
4. Look for an official setting first (Kimi Work settings, release notes): font, text direction, or a custom-CSS feature would beat any patch ([LEGACY 5.B item 5](../LEGACY-APPROACHES.md#b-only-the-cssdom-hooks-changed-the-app-still-starts-and-the-patch-installs)).
5. Never test on the owner's live install without their go-ahead; use `check` or a temp copy.
6. Docs to update: this page, [../AGENT-LOG.md](../AGENT-LOG.md), the Kimi row of [PROJECT-CHAT-HISTORY.md](../PROJECT-CHAT-HISTORY.md), and [README.fa.md](../README.fa.md) (it names 3.2.21 and 3.2.28).

## Known limits and open items

- Whether Kimi actually refuses a modified archive was **never tested** (and should not be on a live install); the claim rests on the fuse bytes and Electron's documented behaviour
  ([ASAR integrity](https://www.electronjs.org/docs/latest/tutorial/asar-integrity)).
- `3.2.21` is no longer installed, so its fuse state is known only from the history.
- No screenshot of Kimi Work with Persian text is archived here; how bad the default rendering is, is not documented on this page.
- Kimi Code Desktop and Kimi Code Web would be separate integrations; none is started.
- `KimiShareTarget.msix` in the install folder is unexplained (inferred: Windows share-target helper); irrelevant to patching.
- The panel's CLI path passes `inspectExe: true`; without it the reason is always `kimi-renderer`, so a status taken without the exe scan can hide `archive-protected`.
