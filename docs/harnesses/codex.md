# Codex Desktop (OWL runtime)

The panel offers an exportable Appearance theme for the content font and a session launcher for direction and chat width. Both use the installed Store app as shipped. Overview: [README.md](README.md). Rules: [../CONTRIBUTING-AGENTS.md](../CONTRIBUTING-AGENTS.md).

## Identity

| Field | Value |
|---|---|
| Product / registry id | Codex Desktop by OpenAI / `codex` |
| Delivery kind | `native` (state `native`, delivery `native`) |
| Executable | `app\ChatGPT.exe` is the UI process; `app\Codex.exe` (20 272 B) is only a launcher (seen). The registry lists `ChatGPT.exe` |
| Package | MSIX `OpenAI.Codex`, publisher id `2p2nqsd0c76g0`, Application Id `App`, manifest `Executable="app/ChatGPT.exe"`; execution alias `chatgpt-desktop.exe`; `SignatureKind: Store` (seen) |
| Package name, entry | `app.asar` `package.json` name `openai-codex-electron`, version `^\d+\.\d+\.\d+$` (the Electron-side version is `26.1120.50957`, not the MSIX version) |
| How the install is discovered | Same MSIX route as Claude ([msix.mjs](../../app/server/msix.mjs)): `Get-AppxPackage -Name OpenAI.Codex` (family `OpenAI.Codex_2p2nqsd0c76g0`) -> `InstallLocation\app`, fallback HKCU `Repository\Packages`; override `RTL_ES_CODEX_DIR`; a path ending in `app\resources` is normalised to `app`. Verified by folder-name regex, `AppxManifest.xml` `Identity Name="OpenAI.Codex"` and `Application Id="App" ... Executable="app/ChatGPT.exe"`, plus `ChatGPT.exe` and `resources\app.asar` |
| Fuses / ASAR integrity | In **`chrome.dll`** (341 061 936 B), not the exe: EnableEmbeddedAsarIntegrityValidation = 1, OnlyLoadAppFromAsar = 1, RunAsNode = 0, NodeOptions env = 0, `--inspect` args = 0 (seen). `ChatGPT.exe` and `Codex.exe` contain no fuse sentinel |
| Admin rights | none needed (nothing is written); administrator rights would **not** help a patch either (see blockers) |
| `patchRevision` / `testedVersion` | none / `26.1215.9514.0` ([install.mjs](../../app/server/install.mjs)). This records a tested build. Display availability depends on the package and renderer checks. The theme UI font size range is 11 to 16. |
| Installed 2026-11-27 (seen) | **26.1120.6357.0** (package folder `OpenAI.Codex_26.1120.6357.0_x64__2p2nqsd0c76g0`, files dated 2026-11-25 12:58); `status` state `native`; `check` passes (`themeFormat codex-theme-v1`, `uiFontSize 11-16`). Only this version is registered with Windows (`Get-AppxPackage`) |
| Runtime facts (seen) | `resources\owl-electron-app.json` `runtimeName: owl`; `resources\owl-app.ini` `UserDataDirectoryName=Codex`, `AppVersion=26.1120.50957`; `158.0.8127.89.manifest` (Chromium 158); `app.asar` 402 897 535 B (384.2 MiB) plus `app.asar.unpacked` |
| Settings | `%LOCALAPPDATA%\RTL Font Agent Harness\codex-settings.json` stores font, direction and width preferences. |

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 26.1215.9514.0 | - | Automatic package and renderer compatibility check | Codex (GPT-6) | 2026-12-22 | Owner confirmed the working display launch before this change. Verified Windows discovery and static compatibility on the installed build. Synthetic tests cover a later version, missing selectors, damaged files and recovery. |
| 26.1215.9514.0 | - | Session launch report | Codex (GPT-6) | 2026-12-22 | Owner reported failure on both routes. Verified separate spawn and pipe errors, late exit status, process guard and copy action with synthetic data. Live cause pending. |
| 26.1215.9514.0 | - | Store package-specific execution alias and private Chromium pipe | Codex (GPT-6) | 2026-12-22 | Matched the registered Store package, alias destination, renderer origin and width/direction anchors in the updated build. The launcher prefers packaged activation and retains a signed executable fallback. Live Codex display invocation remains unverified for this build. |
| 26.1215.8310.0 | - | Session display, startup retry and direct launcher | Codex (GPT-6) | 2026-12-22 | The owner reported a private connection ending during launch. Verified the closed-pipe path, early exit retry, running-process guard and use of saved settings in a fixture. The reported failure's exact live cause remains open. |
| 26.1215.8310.0 | - | Session display via private Chromium pipe, batched paragraph updates during scrolling | Codex (GPT-6) | 2026-12-22 | The owner confirmed the expanded layout in the live app and reported intermittent jumps while scrolling a long chat. An offline fixture using the installed CSS verifies that recycled rows receive their direction before the next frame and that updating one paragraph scans only that paragraph. Live confirmation of the scroll change is pending. |
| 26.1215.8310.0 | - | Session display via private Chromium pipe plus native Appearance theme | Codex (GPT-6) | 2026-12-22 | Superseded. The owner tried the standalone prototype in the installed app and reported better direction with remaining English-prefix paragraphs and no width change. The panel version targeted those cases and the Codex logical width and margin rules. Verified with a Chromium fixture using the installed CSS. |
| 26.1120.6357.0 | - | native Appearance theme (code unchanged) | Claude (Claude Code, Sonnet 5.5) | 2026-11-27 | Installed on owner's machine (OWL runtime). `status` `native`, `check` passes. Investigated read-only: file patching is impossible for four independent reasons (below), so the native route stays. The theme route itself was **not re-run** in the app on this version |
| 26.1117.4957.0 | - | native Appearance theme (`codex-theme-v1`, content font only) | Codex (OpenAI Codex/ChatGPT agent, inferred from chat-history links) | 2026-11-22 | `testedVersion`. `codex.mjs` last edited 2026-11-22 18:42 (seen). Package folder no longer on disk (replaced by 26.1120.6357.0), so its fuses cannot be re-read. History: panel supports content font and UI-size guidance only; direction and width are not under panel control |

## How it works today

**Launch diagnostics.** After a failed display launch, the panel opens **Latest launch report**. Use **Copy report** before refreshing. The elapsed times are relative to the click's server-side handler. Attempt 1 uses the package alias and attempt 2 uses the executable when retry is safe. A preflight stop can leave both attempts absent. The report shows elevation, process counts, launch and pipe events, exit codes observed before the response, and predefined startup error categories. It excludes raw stderr, protocol payloads and conversation text. The panel keeps the report in the page only.

**Chat display.** Choose text direction and chat width in the Codex card. Quit Codex from the system tray and select **Open with chat settings**. Keep the panel service running for the session. **Open normally** starts the regular Store app. The display launcher checks the registered Store installation and the renderer structure. It attaches to the app's renderer through a private inherited Chromium pipe and installs a stylesheet and a text-direction observer in an isolated world. It opens no debugging port and leaves the installed files and saved conversations intact.

**After updates.** Automatic discovery follows the package-specific alias ahead of a remembered folder. The visible Codex card refreshes on focus, every 20 seconds and before display launch. Explicit path overrides remain pinned. Both launchers use [display-compat.mjs](../../app/harnesses/codex/display-compat.mjs) to check the Electron package and inspect the shipped JavaScript for the app origin, conversation, composer, user and assistant messages, and known width rules. The check reads indexed entries in bounded batches and verifies their checksums. A new path or a change to either archive invalidates the process-local cache. Missing or unreadable renderer assets disable the display action. The ordinary launch remains available for a verified installation. The existing Store and alias checks still run at launch. A successful structure check cannot predict a change to startup policy or guarantee the visual result. Run `node --test app/tools/codex-compat.test.mjs` to exercise simulated upgrades.

After saving preferences in the panel, start a later session with [Open Codex with chat settings.cmd](../../app/harnesses/codex/Open%20Codex%20with%20chat%20settings.cmd). That file runs the same launcher without starting the panel server. Keep its console open while using the session. The launcher waits briefly for a tray quit to finish. It verifies that the per-package `chatgpt-desktop.exe` alias resolves to the registered Store executable and starts there. On a startup transport fault, it tries the verified executable directly only after confirming that no instance of the same package family is running. [Microsoft MSIX execution aliases](https://devblogs.microsoft.com/insidemsix/activation-via-command-line/#stable-path-to-an-alias)

The [display code](../../app/harnesses/codex/display.mjs) handles already-rendered paragraphs and virtualized or streaming messages. Automatic direction considers the rest of a sentence after a Latin product name or filename, including text that follows inline code. Code blocks stay left-to-right. **Fill the window** removes the known physical and logical width caps and inline margins for the transcript and composer. It uses the chat pane that remains after side panels, preserving the app's inner padding. **Custom width** caps the column at the requested size.

When the transcript mounts or recycles rows, the direction observer handles the affected text blocks in the mutation batch before the next rendering pass. Changes to row identity attributes alone skip direction work. The app manages its own scroll position.

**Theme flow** ([codex.mjs](../../app/harnesses/codex/codex.mjs), `codexContentTheme`). The panel never reads Codex's settings; the user round-trips a theme:
1. In Codex: `Ctrl+,` -> **Appearance** -> light or dark theme -> **Copy theme** (a string starting `codex-theme-v1:`).
2. Panel: paste it, choose the content font, **copy the theme with the chosen font**.
3. Codex: **Import** into the same light/dark theme. Importing the original theme again is the way back (keep it). The chosen font must be **installed in Windows**; since 2026-11-28 the panel installs its bundled TTF fonts for the user on first run (see [ARCHITECTURE](../ARCHITECTURE.md#fonts)), so Vazirmatn and the others are already available.
4. Set **UI font size** (11 to 16) in the app by hand; `Ctrl+B` collapses the sidebar for more room.

What the code does: requires the `codex-theme-v1:` prefix and length <= 6 000; JSON (raw or `decodeURIComponent`); validates `variant` (`light`/`dark`), `codeThemeId` (string), `theme.fonts.ui` and `.code` (null or string),
hex colours `accent`, `surface`, `ink`, `semanticColors.diffAdded/diffRemoved/skill`, boolean `opaqueWindows`, integer `contrast` 0 to 100. It then sets `theme.fonts.content` to the JSON-quoted family name (or `null` for the original font),
deletes `fonts.contentFace`, and returns `codex-theme-v1:` + `encodeURIComponent(JSON)`. Family names: `IRANYekan` for `iranyekan`, `GanjNameh Sans` for `ganjname`, the custom name for `custom`, otherwise the id with a capital letter
(for example `Vazirmatn`, `Shabnam`). The theme controls the content font. Direction and width come from the display launcher.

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
- **Earlier TCP proposal.** The November investigation considered `--remote-debugging-port` for live styling. The December display launcher uses `--remote-debugging-pipe`. Both mechanisms are discussed in [Legacy approaches](../LEGACY-APPROACHES.md#c-the-anchor-moved-main-process-hook-cannot-be-placed).
- **Official routes to watch:** a direction/width option in Appearance, a custom-CSS or plugin feature, or an unpacked/dev build of the app.

## If a new version breaks it

1. `node app/server/server.mjs status --harness codex`, then `check --harness codex` (reads the whole 384 MB archive into memory; takes a few seconds). Reason texts: "Unrecognized Codex Desktop archive." (`package.json` name is not
   `openai-codex-electron` or the version pattern changed); state `missing` / "This location is not a verified desktop harness installation." (package folder regex, publisher id `2p2nqsd0c76g0`, `Identity Name="OpenAI.Codex"`,
   `Application Id="App"`, `Executable="app/ChatGPT.exe"`, or the exe name moved); "Paste a theme exported using Copy theme in Codex." (prefix, length, or a changed share format).
2. Theme format drift: copy a theme from the new Codex, compare with the checks in `codexContentTheme` (field names under `theme`, `variant`, `codeThemeId`, colours, `contrast`, `opaqueWindows`). If the prefix becomes `codex-theme-v2:`,
   update `themePrefix` and the validation, keep rejecting unknown shapes (never emit a theme the app might misread). Also check that the app still honours `fonts.content`.
3. Re-test patchability on every major runtime change (read-only): fuse bytes in `chrome.dll` and the exe (search sentinel `dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX`; index 4 = integrity, index 5 = only-from-asar), the integrity string in `ChatGPT.exe`
   (`"alg":"SHA256"`), the ACL (`icacls` on `resources\app.asar`), and whether the app ships unpacked. Record the result in the matrix; the conclusion changes only if integrity is off **and** the files are writable (not the case in an MSIX under `WindowsApps`).
4. If the automatic check reports missing markers, recheck the app's top-level `app://-/` renderer, inline-style CSP, transcript and composer attributes, and width rules in `resources/webview.asar`. Keep the compatibility checks and display selectors in sync. Test a saved Persian chat with Latin prefixes and a new chat.
5. Update `testedVersion` after a real theme round trip on the new version; add the matrix row (Rev `-`, App version containing the tested string), an entry in [../AGENT-LOG.md](../AGENT-LOG.md), and the Codex lines in
   [PROJECT-CHAT-HISTORY.md](../PROJECT-CHAT-HISTORY.md) and [README.fa.md](../README.fa.md).

## Known limits and open items

- **Session scope.** **Save settings** remembers the chosen direction and width in the panel. Start each new Codex process with **Open with chat settings** to apply them. Switching conversations within that session keeps the selected display settings.
- The font must be installed in Windows; there is no fallback if it is missing. The app only uses fonts installed in Windows (the panel's first-run installer provides them, including `IRANYekanWeb`, which is the family name the theme now uses for the `iranyekan` option).
- `check` verifies the installed package and theme generator. A live theme import on 26.1215.8310.0 has not been re-run.
- The panel validates the theme's shape, not that Codex will accept it; an old theme import is the revert path, so keep the original string.
- The history lists "check Codex MSIX detection in a normal panel run" as open; from a normal shell `status` works (seen).
- The blockers a to d were read from files; whether OWL really refuses a modified archive was **not tested** (and should not be on a live install).
- The screenshot from the owner confirms the full-width transcript and composer in the official app. The scrolling adjustment has been verified in the offline fixture.
