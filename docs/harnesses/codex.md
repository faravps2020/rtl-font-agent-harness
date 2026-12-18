# Codex Desktop (OWL runtime)

Delivery kind `native`: the panel does **not** touch the app. It rewrites the content font inside the app's own exportable Appearance theme, and the user imports that theme. The app
**cannot be file-patched** (analysis below, 2026-11-27). Overview: [README.md](README.md). Rules: [../CONTRIBUTING-AGENTS.md](../CONTRIBUTING-AGENTS.md).

## Identity

| Field | Value |
|---|---|
| Product / registry id | Codex Desktop by OpenAI ("Codex Desktop (native Appearance)") / `codex` |
| Delivery kind | `native` (state `native`, delivery `native`) |
| Executable | `app\ChatGPT.exe` is the UI process; `app\Codex.exe` (20 272 B) is only a launcher (seen). The registry lists `ChatGPT.exe` |
| Package | MSIX `OpenAI.Codex`, publisher id `2p2nqsd0c76g0`, Application Id `App`, manifest `Executable="app/ChatGPT.exe"`; execution alias `chatgpt-desktop.exe`; `SignatureKind: Store` (seen) |
| Package name, entry | `app.asar` `package.json` name `openai-codex-electron`, version `^\d+\.\d+\.\d+$` (the Electron-side version is `26.1120.50957`, not the MSIX version) |
| How the install is discovered | Same MSIX route as Claude ([msix.mjs](../../app/server/msix.mjs)): `Get-AppxPackage -Name OpenAI.Codex` (family `OpenAI.Codex_2p2nqsd0c76g0`) -> `InstallLocation\app`, fallback HKCU `Repository\Packages`; override `RTL_ES_CODEX_DIR`; a path ending in `app\resources` is normalised to `app`. Verified by folder-name regex, `AppxManifest.xml` `Identity Name="OpenAI.Codex"` and `Application Id="App" ... Executable="app/ChatGPT.exe"`, plus `ChatGPT.exe` and `resources\app.asar` |
| Fuses / ASAR integrity | In **`chrome.dll`** (341 061 936 B), not the exe: EnableEmbeddedAsarIntegrityValidation = 1, OnlyLoadAppFromAsar = 1, RunAsNode = 0, NodeOptions env = 0, `--inspect` args = 0 (seen). `ChatGPT.exe` and `Codex.exe` contain no fuse sentinel |
| Admin rights | none needed (nothing is written); administrator rights would **not** help a patch either (see blockers) |
| `patchRevision` / `testedVersion` | none (no revision) / `26.1117.4957.0` ([install.mjs](../../app/server/install.mjs)); `config.normalize(..., 'codex')` limits the UI font size guidance to 11 to 16 |
| Installed 2026-11-27 (seen) | **26.1120.6357.0** (package folder `OpenAI.Codex_26.1120.6357.0_x64__2p2nqsd0c76g0`, files dated 2026-11-25 12:58); `status` state `native`; `check` passes (`themeFormat codex-theme-v1`, `uiFontSize 11-16`). Only this version is registered with Windows (`Get-AppxPackage`) |
| Runtime facts (seen) | `resources\owl-electron-app.json` `runtimeName: owl`; `resources\owl-app.ini` `UserDataDirectoryName=Codex`, `AppVersion=26.1120.50957`; `158.0.8127.89.manifest` (Chromium 158); `app.asar` 402 897 535 B (384.2 MiB) plus `app.asar.unpacked` |
| Settings | `%LOCALAPPDATA%\RTL Font Agent Harness\codex-settings.json` (font choice and UI-size guidance only; written when the panel saves, not present on 2026-11-27) |

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 26.1120.6357.0 | - | native Appearance theme (code unchanged) | Claude (Claude Code, Sonnet 5.5) | 2026-11-27 | Installed on owner's machine (OWL runtime). `status` `native`, `check` passes. Investigated read-only: file patching is impossible for four independent reasons (below), so the native route stays. The theme route itself was **not re-run** in the app on this version |
| 26.1117.4957.0 | - | native Appearance theme (`codex-theme-v1`, content font only) | Codex (OpenAI Codex/ChatGPT agent, inferred from chat-history links) | 2026-11-22 | `testedVersion`. `codex.mjs` last edited 2026-11-22 18:42 (seen). Package folder no longer on disk (replaced by 26.1120.6357.0), so its fuses cannot be re-read. History: panel supports content font and UI-size guidance only; direction and width are not under panel control |

## How it works today

**Theme flow** ([codex.mjs](../../app/harnesses/codex/codex.mjs), `codexContentTheme`). The panel never reads Codex's settings; the user round-trips a theme:
1. In Codex: `Ctrl+,` -> **Appearance** -> light or dark theme -> **Copy theme** (a string starting `codex-theme-v1:`).
2. Panel: paste it, choose the content font, **copy the theme with the chosen font**.
3. Codex: **Import** into the same light/dark theme. Importing the original theme again is the way back (keep it). The chosen font must be **installed in Windows**; since 2026-11-28 the panel installs its bundled TTF fonts for the user on first run (see [ARCHITECTURE](../ARCHITECTURE.md#fonts)), so Vazirmatn and the others are already available.
4. Set **UI font size** (11 to 16) in the app by hand; `Ctrl+B` collapses the sidebar for more room.

What the code does: requires the `codex-theme-v1:` prefix and length <= 6 000; JSON (raw or `decodeURIComponent`); validates `variant` (`light`/`dark`), `codeThemeId` (string), `theme.fonts.ui` and `.code` (null or string),
hex colours `accent`, `surface`, `ink`, `semanticColors.diffAdded/diffRemoved/skill`, boolean `opaqueWindows`, integer `contrast` 0 to 100. It then sets `theme.fonts.content` to the JSON-quoted family name (or `null` for the original font),
deletes `fonts.contentFace`, and returns `codex-theme-v1:` + `encodeURIComponent(JSON)`. Family names: `IRANYekan` for `iranyekan`, `GanjNameh Sans` for `ganjname`, the custom name for `custom`, otherwise the id with a capital letter
(for example `Vazirmatn`, `Shabnam`). `ui` and `code` fonts and all colours are left as they were. **There is no direction handling and no width handling.**

**Why file patching is impossible on 26.1120.6357.0** (all seen on 2026-11-27 unless tagged; nothing on the install was changed):

| # | Blocker | Evidence |
|---|---|---|
| a | **ASAR integrity and only-from-asar are on, and the check sits in `chrome.dll`.** Every patch of this project rewrites the ASAR header, so the app would refuse to start. The unpacked-folder route that worked for AutoClaw is closed by OnlyLoadAppFromAsar. RunAsNode, NODE_OPTIONS and `--inspect` fuses are off. | `chrome.dll` fuse bytes (wire v1, 9 fuses): `0 1 0 0 1 1 0 0 1`. `ChatGPT.exe` embeds `[{"file":"resources\\app.asar","alg":"SHA256","value":"e2e96f141357d2d96c1665ca6dc44effa77f1760e4ecf5d96a9eddc652919922"}]`; SHA-256 of the 4 158 708-byte `app.asar` header JSON is exactly `e2e96f14...9922`. |
| b | **No write access, even for administrators.** | `app.asar` owner `NT AUTHORITY\SYSTEM`; ACL: `NT SERVICE\TrustedInstaller` Full, `SYSTEM` Full, Users and app-container SIDs read/execute. There is no Administrators entry at all, so an elevated token only gets Users' read/execute. "Run as administrator" (enough for QwenWork in `Program Files`) does not help. |
| c | **Store-signed MSIX; patches would not survive updates.** | `AppxBlockMap.xml` (2.6 MB) and `AppxSignature.p7x` in the package root; `SignatureKind: Store`; each update creates a new versioned folder (26.1117.4957.0 is gone, replaced by 26.1120.6357.0). |
| d | **No single anchor, and the installer would not even look.** | `app.asar` is 384.2 MiB, over the default 256 MiB `maxArchiveBytes`; header lists 6 top-level entries (`.owl-cjs-cache.json`, `.vite`, `native-menu-locales`, `node_modules`, `package.json`, `webview`); 23 `early-bootstrap-*.js` chunks and 35 `.owl-cjs-cache` files; no unique `entry-app`-style line. `embeddingDisabled()` scans only the exe, finds no sentinel and returns false, so a generic attempt would stop with `archive-protected` for the wrong reason. |

## Legacy and history

- **Why the native theme from the start (history, 2026-11-22).** The earliest Codex work found that selecting the `WindowsApps` path was enough to identify the package, and the project's general features use Codex's own Appearance
  system instead of any file change (the history does not say what was tried first, inferred). The theme code was written against 26.1117.4957.0. That choice predates the fuse analysis; whether 26.1117.4957.0 had the same fuses is **unverified** (folder gone).
- **2026-11-27 analysis** (table above) confirmed the choice on the newer OWL build: Chromium 158 runtime, `Codex.exe` launcher, UI in `ChatGPT.exe` + `chrome.dll`, split `early-bootstrap-*` bundles.
- **Techniques that cannot be reused here**, per [LEGACY-APPROACHES](../LEGACY-APPROACHES.md): asar append + hook (3.1, blocked by a and b), HTML injection (3.2/3.3, same archive), unpacked folder (AutoClaw, blocked by `OnlyLoadAppFromAsar`),
  preload patch, Cordis plugins (DeepSeek-specific), core CSS edit (3.6, VS Code forks only). The documented fallback order for `archive-protected` is [LEGACY 5.D](../LEGACY-APPROACHES.md#d-archive-protected-asar-integrity-fuse-on): native settings (used), DevTools snippet, plugin route.
- **Untested idea (unverified):** start `ChatGPT.exe` (or the alias `chatgpt-desktop.exe`, declared in the manifest) with `--remote-debugging-port=<port>` and inject the shared `renderer.js` and a stylesheet over the Chrome DevTools Protocol, without
  touching any file. Unknown whether the OWL runtime honours the switch; it must be started manually each time (no Start-menu hook); and a debug port lets any local process control the app, so it needs the owner's explicit approval and a security look first
  ([LEGACY 5.C item 8](../LEGACY-APPROACHES.md#c-the-anchor-moved-main-process-hook-cannot-be-placed)).
- **Official routes to watch:** a direction/width option in Appearance, a custom-CSS or plugin feature, or an unpacked/dev build of the app.

## If a new version breaks it

1. `node app/server/server.mjs status --harness codex`, then `check --harness codex` (reads the whole 384 MB archive into memory; takes a few seconds). Reason texts: "Unrecognized Codex Desktop archive." (`package.json` name is not
   `openai-codex-electron` or the version pattern changed); state `missing` / "This location is not a verified desktop harness installation." (package folder regex, publisher id `2p2nqsd0c76g0`, `Identity Name="OpenAI.Codex"`,
   `Application Id="App"`, `Executable="app/ChatGPT.exe"`, or the exe name moved); "Paste a theme exported using Copy theme in Codex." (prefix, length, or a changed share format).
2. Theme format drift: copy a theme from the new Codex, compare with the checks in `codexContentTheme` (field names under `theme`, `variant`, `codeThemeId`, colours, `contrast`, `opaqueWindows`). If the prefix becomes `codex-theme-v2:`,
   update `themePrefix` and the validation, keep rejecting unknown shapes (never emit a theme the app might misread). Also check that the app still honours `fonts.content`.
3. Re-test patchability on every major runtime change (read-only): fuse bytes in `chrome.dll` and the exe (search sentinel `dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX`; index 4 = integrity, index 5 = only-from-asar), the integrity string in `ChatGPT.exe`
   (`"alg":"SHA256"`), the ACL (`icacls` on `resources\app.asar`), and whether the app ships unpacked. Record the result in the matrix; the conclusion changes only if integrity is off **and** the files are writable (not the case in an MSIX under `WindowsApps`).
4. If the owner approves the CDP experiment, do it on the live install only by launching with a flag (no file change) and record the outcome in this page, success or failure.
5. Update `testedVersion` after a real theme round trip on the new version; add the matrix row (Rev `-`, App version containing the tested string), an entry in [../AGENT-LOG.md](../AGENT-LOG.md), and the Codex lines in
   [PROJECT-CHAT-HISTORY.md](../PROJECT-CHAT-HISTORY.md) and [README.fa.md](../README.fa.md).

## Known limits and open items

- **No right-to-left control and no width control.** Direction in Persian conversations is whatever Codex does by itself; only the content font changes.
- The font must be installed in Windows; there is no fallback if it is missing. The app only uses fonts installed in Windows (the panel's first-run installer provides them, including `IRANYekanWeb`, which is the family name the theme now uses for the `iranyekan` option).
- `testedVersion` (`26.1117.4957.0`) is not the installed version; the theme import was **not re-run** on 26.1120.6357.0, only the code path was checked (`check` passes). The theme format on the new build was not compared with a fresh export.
- The panel validates the theme's shape, not that Codex will accept it; an old theme import is the revert path, so keep the original string.
- The history lists "check Codex MSIX detection in a normal panel run" as open; from a normal shell `status` works (seen).
- The blockers a to d were read from files; whether OWL really refuses a modified archive was **not tested** (and should not be on a live install).
- Untested: CDP injection, any official extension point, whether `Codex.exe` (launcher) honours different arguments than `ChatGPT.exe`.
