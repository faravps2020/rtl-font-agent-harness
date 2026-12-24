# Agent log

Newest first. Format and rules: [CONTRIBUTING-AGENTS.md](CONTRIBUTING-AGENTS.md).
Attribution of work before 2026-11-27 is **inferred**: [PROJECT-CHAT-HISTORY.md](PROJECT-CHAT-HISTORY.md) originally referenced its
screenshots in ChatGPT/Codex library files (personal archive links removed from the public copy), so the earlier agent is recorded as "Codex (OpenAI Codex/ChatGPT agent, inferred)".
The history does not say which agent produced which revision, so earlier revisions are attributed as a group.

## 2026-12-24 · Gemini (Gemini Helium) · Remove Antigravity width control and point to built-in Fill setting
- **Harness / revision:** antigravity r4 → r5 (2.43.1; conversation width handed back to Antigravity)
- **Changed:** `app/inject/config.cjs`, `app/inject/chat.css`, `app/inject/electron-hook.cjs`, `app/inject/renderer.js`, `app/harnesses/antigravity/hub-compat.mjs`, `app/server/install.mjs`, `app/panel/index.html`, `app/panel/panel.css`, `app/panel/panel.js`, `app/panel/i18n/en.json`, `app/panel/i18n/fa.json`, `app/tools/antigravity-width.test.mjs`, `docs/harnesses/antigravity.md`, `docs/harnesses/README.md`, `README.md`, `README.fa.md`
- **Verified:** All 7 unit tests (`antigravity-width.test.mjs`, `codex-compat.test.mjs`), JS syntax checks, `check --harness antigravity` (2.43.1), `verify-docs` (0 errors; only the 2 expected local-only font warnings), temp-copy r5 install/repeat/saveSettings/restore round-trip with SHA-256 verification, and HTTP panel smoke test (`/`, `/chat.css`, `/api/state?harness=antigravity`, `/i18n/*.json`) passed.
- **Open / not verified:** Live Antigravity `2.43.1` install was not modified and the updated r5 patch/panel notice were not visually verified in the running app.

## 2026-12-22 - Codex (GPT-6.2 Sol) - Update the English and Persian project guides

- **Changed** Added the Codex launch workflow, the Hermes r3 width fix and the Chrome workflows for Gemini and Kimi to both public READMEs.
- **Verified** The owner confirmed the Codex session display and Hermes full width on the installed Windows builds. The latest Codex compatibility check was verified against the installed package and simulated upgrades.

## 2026-12-22 - Codex (GPT-6) - Detect compatible Codex updates automatically

- **Harness / revision** Codex Desktop 26.1215.9514.0, session launcher.
- **Changed** Replaced the two-version gate with a read-only package and renderer check in discovery, status, check and display launch. Prefer the active Store alias, recheck the visible card and explain missing markers in English and Persian.
- **Verified** The installed build passed Windows discovery and the static check. Synthetic upgrades covered new versions, disappearing selectors, stale CSS, wrong package identity, damaged archives and recovery.
- **Open** The owner confirmed the previous launch on 26.1215.9514.0. No later live build or live launch with this new check was tested.

## 2026-12-22 - Codex (GPT-6) - Separate launch diagnostics for the two Codex paths

- **Harness / revision** Codex 26.1215.9514.0, session launcher.
- **Changed** Added a bounded, copyable report to the local display response and the English and Persian panel. Include elapsed time, elevation, process checks and independent launch events.
- **Verified** Simulated denied spawn followed by pipe EOF and a delayed exit. Checked the panel handler, automatic expansion, copying and early stop with a running instance. The owner confirmed Hermes r3 width.
- **Open** Await the actual Windows launch report before diagnosing the two failures.

## 2026-12-22 - Codex (GPT-6) - Correct Codex package activation and Hermes Portal width

- **Harness / revision** Codex 26.1215.9514.0, hermes r3 on 1.0.8, Kimi 3.2.31, Gemini 1.29.2.
- **Changed** Prefer Codex's verified package alias and gate fallback by process identity across versions. Widen the actual Portal transcript and both composer variants in Hermes. Separate the Windows and web launch actions and select a Chrome profile where RTL AI Studio is detected when possible.
- **Verified** Read the registered Codex package and alias destination, Hermes's stock Portal CSS and the profile extension settings for Kimi and Gemini.
- **Open** The updated Codex's live display transport must be verified after the user closes the current session.

## 2026-12-22 - Codex (GPT-6) - Handle Codex startup exits and add chat launch controls

- **Harness / revision** Codex 26.1215.8310.0 session display, Hermes 1.0.8 / r2, Kimi 3.2.31 and Gemini 1.29.2 web-chat launch.
- **Changed** Added a direct Codex display launcher that reads saved settings. New launches allow the tray process to quit and retry a closed connection once when Codex exited. Updated Hermes detection for the installed renderer SDK and exposed apply-and-open. Added Chrome chat windows with a profile selector for Kimi and Gemini.
- **Verified** Checked the packaged Hermes SDK and used a temporary home to build, update and remove the plugin. Tested Codex startup and retry using a fixture. Read the installed Kimi and Gemini packages and verified the web targets against the RTL AI Studio manifest.
- **Open** Live confirmation of the reported Codex startup case and any Chrome profile-specific extension behavior in the user's signed-in chats.

## 2026-12-22 - Codex (GPT-6) - Reduce direction work while scrolling Codex history

- **Harness / revision** Codex Desktop 26.1215.8310.0, session display.
- **Changed** Update only affected text blocks in the DOM mutation batch, before the next rendering pass. Skip identity-only changes on virtualized rows and document the session-scoped settings in the panel.
- **Verified** The owner's screenshot confirms fill width in the official app. A Chromium fixture using the installed CSS reduced text scans for a single paragraph edit from 38 to 1. Recycled rows received direction before the next frame and the fixture's scroll position stayed fixed over row replacements.
- **Open** Scroll behavior on the owner's long conversation after restarting the updated session.

## 2026-12-22 - Codex (GPT-6) - Add Codex chat direction and width to the panel

- **Harness / revision** Codex Desktop 26.1215.8310.0, session display alongside the native theme.
- **Changed** Added an explicit display launch using a private Chromium pipe. Updated automatic direction for paragraphs beginning with English labels and filenames. Added the transcript and composer sizing rules for app default, custom and fill widths.
- **Verified** The owner reported partial improvement with the standalone prototype. The new display code passed a Chromium fixture using the installed stylesheet, with mixed paragraphs, existing messages, all three width modes, and window resizing. A panel fixture verified the Persian controls, the display launch request, and the fallback on other app versions. The read-only Codex package check passed.
- **Open** Live confirmation of the updated mixed paragraphs and full-width layout in the owner's Codex window.

## 2026-12-22 - Codex (GPT-6) - Fix Accio Work fill width

- **Harness / revision** Accio Work 0.42.1, r1 → r2.
- **Changed** Overrode the transcript resize observer's inline width and both composer width caps. The fit and custom modes use the space available inside the chat pane.
- **Verified** The panel detects the installed r1 patch and offers an update. On a copy, r1 → r2 preserves verified backups. The Accio Electron sample reproduced the 800 px cap on r1 and measured full width on r2 at two window sizes. Custom width and original mode also passed.
- **Open** Visual confirmation in the owner's signed-in chat after updating the patch.

## 2026-12-22 - Codex (GPT-6) - Add Accio Work

- **Harness / revision** Accio Work 0.42.1, r1.
- **Changed** Added the panel card, localized text, active-version discovery and a chat hook for direction, font and width. Accio and Vibe share Windows ASAR checksum handling.
- **Verified** Panel discovery and installed icon, `check --harness accio` and `check --harness vibe`. Install, repeat apply, active-version change guard and byte-for-byte restore passed on a copy. A sample conversation in the copied Electron runtime confirmed RTL and LTR, Vazirmatn, width and live settings updates.
- **Open** Live appearance verification in the owner's signed-in Accio conversation.

## 2026-12-19 - Codex (GPT-6) - Bilingual README harness logos and contact

- **Changed** Added a linked row of harness logos to both landing pages, updated the app count and added the maintainer's Telegram contact.
- **Verified** All logo URLs returned images, all harness guide links resolve, and GitHub's Markdown renderer kept the gallery and contact link in both languages.

## 2026-12-19 - Codex (GPT-6) - Repair Vibe support for 1.13.0

- **Harness / revision** Vibe r1 → r2.
- **Changed** Updated the entry check and WebContents attachment, scoped Vibe editor styling, and paired the rewritten archive with the embedded checksum in `Vibe.exe`. Both original files have verified backups. Existing r1 installations can be updated or restored.
- **Verified** The project owner tested Vibe 1.13.0 through the panel and confirmed the patch works. `check --harness vibe`, panel detection and the installed icon also passed. On a temporary copy, apply, repeat apply, r1 migration, recovery with the original executable, rejection of a mismatched executable and byte-for-byte restore passed. A simulated web contents verified origin checks and live settings.

## 2026-12-19 - WorkBuddy AI (fast) - Vibe (Mistral Vibe Desktop) harness r1

- **Harness / revision** vibe r1, app version 1.12.0 (`%LOCALAPPDATA%\Programs\le-chat-desktop\Vibe.exe`).
- **Changed** New `app/harnesses/vibe/vibe-compat.mjs` and `vibe-chat.css`; `app/server/install.mjs` gained the registry entry, `compatibilityMessages` (`vibe-view`, `vibe-layout`, `vibe-fuses`), optional `fusePatch` support (backup `Vibe.exe.rtl-es-<sha256>.bak`, `exeHash` in `patch.json`, fuse-aware status/install/restore/validate); `app/inject/electron-hook.cjs` `trustedUrl` accepts `profile.origin + '/'` prefixes; `app/server/discovery.mjs` override `RTL_ES_VIBE_DIR`; panel `fallbackHarnesses`, `i-vibe` fallback symbol and en/fa keys `harness.vibe.desc`, `compat.vibe-*`; docs `docs/harnesses/vibe.md`, harness matrix, READMEs, ARCHITECTURE.
- **Verified** `node app/server/server.mjs check --harness vibe` passes against the installed 1.12.0 build. On a temporary copy: install → state `installed`, backup verified (archive and executable), `patch.json` has `exeHash`; restore → executable and asar hashes and fuse string (`010011001`) are byte-identical to the originals; repeated apply works; status reports `needsUpgrade` after a fuse is re-enabled. The real install was not touched.
- **Open / not verified** Visual check in the running Vibe window is pending (owner to test); the app's updater may replace the patched executable.

## 2026-12-18 - WorkBuddy AI (DeepSeek-V4.1-Flash) - RTL layout for the Persian guides on GitHub

- **Harness / revision** none (README.fa.md, docs/README.fa.md, docs/github-vazirmatn.user.css, docs/README.md).
- **Changed** Wrapped both Persian guides in `<div dir="rtl">` (centered header block, body right-to-left, tables inherit RTL, code blocks wrapped in `<div dir="ltr">`), reworded the few paragraphs, list items and headings that began with Latin words so GitHub's per-block `dir="auto"` resolves to RTL, and added the optional Stylus userstyle `docs/github-vazirmatn.user.css` (GitHub strips `<style>`, `style="..."` and `<font>` from READMEs, so the Vazirmatn font cannot be forced from the repository itself).
- **Verified** Rendered both files with GitHub's Markdown API: `<div dir="rtl">` wrapper and three RTL tables kept, code blocks inside `<div dir="ltr">`, every body block resolves RTL. Checked the live blob page with a temporary probe branch (deleted afterwards): `<style>` is escaped, `style` and `<font>` are stripped, `dir` and `align` are kept.
- **Open / not verified** Vazirmatn on github.com needs the userstyle in the visitor's browser; not testable from the repository.

## 2026-12-18 - WorkBuddy AI (DeepSeek-V4.1-Flash) - Public release preparation

- **Harness / revision** none (landing pages, repository metadata, documentation cleanup, screenshots).
- **Changed** Added root `README.md` (English) and `README.fa.md` (Persian), `.gitignore`, `.gitattributes` and two sanitized screenshots under `docs/screenshots/`. Replaced local user paths and removed personal archive links from `docs/PROJECT-CHAT-HISTORY.md`, `docs/harnesses/t3code.md`, `docs/LEGACY-APPROACHES.md` and `archive/legacy/*`; updated `docs/README.md`, `docs/README.fa.md`, `docs/CONTRIBUTING-AGENTS.md`, `docs/harnesses/README.md`. `app/tools/verify-docs.mjs` now allows the public root files (and the local-only `ScreenShot/` folder, which stays git-ignored).
- **Verified** `verify-docs` passes on a clean export of the commit and in the local working copy (where `.git`, `ScreenShot/`, `app/fonts/iranyekan/` and the font fingerprint exist); the committed tree contains no IRANYekan files, no font fingerprint, no personal paths or links.
- **Open / not verified** Publishing to GitHub is left to the owner (`gh repo create ... --push`).

## 2026-12-17 - Codex (GPT-6) - Hermes DevTools snippet

- **Harness / revision** Hermes r2, MSIX 2026.8388.516.0, and a read-only review of Kimi Desktop 3.2.31.
- **Changed** Added copy and restore controls for the built-in Hermes DevTools route. The snippet shares the existing typography and layout rules and checks for an active plugin before applying.
- **Verified** The installed Hermes bundle exposes DevTools for the conversation window and passes the snippet compatibility check. A Chromium fixture confirmed RTL for both message roles, Vazirmatn, the configured width and restoration, under a strict style policy. The live Hermes window was not used for verification.
- **Kimi review** The upstream theme manager opens a separate CDP session and tracks both Work and Chat renderers. The panel retains Kimi diagnostics.

## 2026-12-17 - Codex (GPT-6) - Corrected WorkBuddy Developer Tools activation

- **Harness / revision** WorkBuddy r2, app version 5.12.5.
- **Changed** Replaced the profiling environment flag on the launcher with an explicit control for WorkBuddy's own `perfProfiling` preference. The panel resolves `.workbuddy-ai` from WorkBuddy's packaged product metadata and preserves other settings.
- **Verified** The owner's Help menu omitted Developer Tools and the WorkBuddy main log had no profiling-enabled entry. The installed 5.12.5 profiling module read the preference correctly in a temporary profile. Panel API tests verified enabling, disabling, preserving unrelated settings and declining malformed settings files.
- **Open** The actual user profile was read only. Developer Tools has yet to be opened on the user's restarted WorkBuddy window.

## 2026-12-17 - Codex (GPT-6) - WorkBuddy AI appearance controls

- **Harness / revision** WorkBuddy r1, app version 5.12.5.
- **Changed** Added localized controls for generating and restoring an appearance snippet, starting WorkBuddy with its built-in DevTools option, and applying RTL, font and width to the conversation. The original archive is read for compatibility checks.
- **Verified** The installed release passes `check --harness workbuddy`. Browser and panel API tests covered mixed scripts, font loading, editing, responsive width, table overflow, reapplying and restoring. A launcher fixture verified the profiling flag is scoped to the special launch action. The open WorkBuddy window uses the expected local renderer path.
- **Open** The existing WorkBuddy process stayed in the system tray after closing the window. Relaunching restored the same window, so the snippet could only be executed on the browser fixture during this session.

## 2026-12-17 - Codex (GPT-6) - WorkBuddy AI panel integration
- **Harness / version** WorkBuddy AI 5.12.5, versioned Electron runtime.
- **Changed** Added launcher discovery, runtime identification, archive compatibility reporting, and the localized panel card with the installed icon.
- **Verified** Panel API detected the installed build, accepted the runtime executable as a manual path, and served its persisted Windows icon. A fixture confirmed that incomplete update folders are skipped.

## 2026-12-14 - Codex (GPT-6) - DeepSeek Harness bundle compatibility
- **Harness / revision** DeepSeek r5 on Windows 0.3.0-rc.2.
- **Changed** Discover chat anchors and the markdown typography class in packaged CSS and JavaScript. Match the main window's navigation by its structure, check the patched entry's ES module syntax, and report ambiguous markdown candidates explicitly.
- **Verified** The installed archive passed `check`. A copy passed installation, local renderer scope and byte-for-byte restore. A simulated update with the bundle, window variable and class renamed was reapplied automatically. Ambiguous CSS was rejected.

## 2026-12-14 - Codex (GPT-6) - Persistent installed icon cache
- **Changed** Added a per-harness disk cache and startup icon keys that are available before Windows installation scans. Discovery and patch runs refresh icons when the source changes, and the home page updates its cards in place.
- **Verified** Filled the cache for all 14 installed apps. A new Chromium session displayed all 14 cached icons in 348 ms with installation requests blocked. An isolated server test covered refresh on a version change, corrupt-record fallback, and cached icons before discovery.

## 2026-12-14 - Codex (GPT-6) - Automatic reapply control and guidance
- **Changed** Replaced the oversized checkbox with a keyboard-accessible switch styled for both directions. The card explains the panel server lifetime, app exit, consent and restore behaviour, and shows a waiting message while an enabled reapply needs the app to exit.
- **Verified** Chromium fixture checked Persian RTL at desktop and 340 px, English LTR in dark mode, Space activation, the waiting message, disclosure and rollback after a rejected save.

## 2026-12-12 - Codex (GPT-6) - Antigravity HTTP Hub and automatic reapply
- **Harness / revision** Antigravity r4 on Windows 2.40.0. Automatic reapply is available for file-patched harnesses with an opted-in installation.
- **Changed** The Antigravity inspector now verifies the exact local HTTP or HTTPS origin recorded by the vendor. The panel waits for a stable update and a closed app, then uses the existing patcher and backup. Restore turns the option off.
- **Verified** `check` passed on the installed build. A temporary-copy test exercised origin rejection, process-exit handling, simulated update, saved settings, verified backup, restore and refusal to touch an unsupported origin.

## 2026-12-08 - Codex (GPT-6) - Craft Anything discovery
- **Harness / revision** Craft Anything 0.6.1, desktop diagnostics.
- **Changed** Added executable metadata verification, the panel card and launch action, and records of the install and data folders. The native egui interface has no panel appearance controls.
- **Verified** Windows identified both installed executables and their versions. The panel endpoint detected version 0.6.1 and returned the installed Windows icon. The desktop check rejected a renamed copy of the CLI. The running build was left in place.

## 2026-12-08 - Codex (GPT-6) - Cursor and Kiro panel integration
- **Harness / revision** Cursor r1 on Windows 3.32.24 and Kiro r1 on Windows 1.4.178 with built-in agent 1.1.939.
- **Changed** Added two panel cards, install discovery, translated status and verified local chat styling hooks. Added the version matrices and recorded the legacy Niro RTL residue found in Kiro.
- **Verified** Patch generation against both installed builds. Install, repeat install, settings changes and byte-for-byte restore on temporary copies. Chromium fixtures exercised mixed text, selected font, width and tables. Local application of the patch remains with the owner through the panel.

## 2026-12-07 - Codex (GPT-6) - Installed Windows icons and responsive panel home
- **Changed** The header reads RTL + Font + Responsive and the Persian heading names the agent harness. The introduction uses the available width. Cards and icons resize with the grid.
- **Changed** Cards, tabs, harness headers and previews load icons from verified Windows installations. MSIX launch icons use the manifest asset and desktop executables use Windows icon extraction. The server keeps icons in memory.
- **Verified** Extracted valid PNGs for all 11 installed harnesses. The panel's HTTP response matched the Codex MSIX icon byte for byte. In Chromium the home grid moved from four to one column across tested widths of 1200 to 245 px. The Persian introduction fit on one line at the desktop width and wrapped at narrower widths.

## 2026-12-07 - Codex (GPT-6) - Claude Chat and Cowork snippet
- **Harness / revision** Claude r4, Windows package 18.35363.2.0.
- **Changed** Extended the Code snippet with Chat and Cowork routes, current editor targets, and chat column width. Updated the English and Persian panel guides.
- **Verified** Inspected the installed renderer assets and generated r4 through the panel's compiler. Chromium fixtures passed Chat, Cowork and Code rendering, route switching, editor direction, width, reset and the origin guard.
- **Open** Visual verification in Claude Desktop after replacing the saved snippet.

## 2026-12-07 - Codex (GPT-6) - OpenCode Desktop integration
- **Harness / revision** OpenCode r1, Windows 2.4.5.
- **Changed** Added detection, panel card, localized status, and a patch for chat typography, RTL and responsive width. The hook scopes CSS and renderer code to the packaged conversation UI.
- **Verified** Automatic discovery reports ready and `check` generates a valid r1 archive. Applying, repeating and restoring on a temporary copy passed. The route guard accepted the packaged app's session routes and rejected remote and preview contents. A Chromium fixture checked mixed text, the selected font rule, editor direction, table overflow, shared widths and resetting to the original layout.
- **Open** Visual verification in the live OpenCode window after applying from the panel.

## 2026-12-06 - Codex (GPT-6) - QwenWork follow-up question form
- **Harness / revision** QwenWork r7, version 2.1.0, Windows build 26120204.
- **Changed** Added the question prompt, heading, labels, descriptions, custom inputs and answered records to the QwenWork styling profile. Mixed text prefers RTL in Auto. The question option slot allows direction detection inside its buttons.
- **Verified** Identified the card in the live install's renderer bundle. `check` builds r7 for 2.1.0 and 2.0.0. `status` reports the installed r6 is eligible for upgrade. A Chromium fixture checked mixed and English-only text, option number placement, live input, selected font, native controls and resetting to original settings.
- **Open** Visual verification in the live QwenWork window after applying r7 from the panel.

## 2026-12-04 - Codex (GPT-6) - Gemini Desktop 1.24.1
- **Harness / revision** Gemini Desktop 1.24.1, diagnostics and Chrome web-app setup.
- **Changed** Added version-folder discovery, build-info version reading, localized compatibility status and a Gemini Web action with instructions for the existing RTL AI Studio extension.
- **Verified** The installed build identifies as Gemini 1.24.1, with ASAR integrity and OnlyLoadAppFromAsar enabled. Production restricts DevTools and extension-loading flags. A fixture verified launcher and version-folder resolution after an update. The panel displays the localized diagnosis and web guide. The adjacent extension includes Vazirmatn and the Gemini responsive-layout module, and its width tests passed.
- **Open** Visual verification of the Chrome web app with the user's extension profile.

## 2026-12-03 - Codex (GPT-6) - QwenWork 2.1.0 and update detection
- **Harness / revision** QwenWork r6, version 2.1.0, Windows build 26120204.
- **Cause** The saved installation path selected the patched 2.0.0 folder. The 2.1.0 build redistributed the existing chat hooks, so r5 rejected it with `qwenwork-layout`.
- **Changed** Discovery prefers the verified active build named by `updater.cfg`. The compatibility check finds chat markers across renderer bundles and identifies bootstrap and renderer loading without relying on exact indentation or bundler names.
- **Verified** The active installation reports `ready`. `check` passes on 2.1.0 and 2.0.0. Applying r6 and restoring on a temporary copy of 2.1.0 preserved the original SHA-256. A simulated major update with changed bundle and variable names used the new folder and retained saved RTL, Vazirmatn and fit width. Reapplying was idempotent. An ambiguous bootstrap, missing DOM marker and invalid updater version were rejected.
- **Open** Live appearance in QwenWork 2.1.0 awaits application from the panel.

## 2026-12-02 — Codex (GPT-6) — Hermes Agent local appearance plugin
- **Harness / revision:** hermes r1, Desktop 0.23.5, MSIX 2026.7946.591.0.
- **Changed:** MSIX discovery and local plugin apply/remove, responsive transcript and dock width, bidirectional conversation text, in-panel English and Persian guides to native Appearance, and harness documentation.
- **Verified:** installed package manifest and renderer hooks, `status` and `check`, plus apply, repeat apply and remove with a temporary Hermes home and an unchanged package hash.
- **Open / not verified:** appearance inside the signed Hermes GUI on the owner's machine.

## 2026-11-30 — Codex (GPT-6) — AutoClaw 2.6.1 and reapply after updates
- **Harness / revision:** autoclaw r3, tested on 2.6.1.
- **Changed:** `app/harnesses/autoclaw/autoclaw-compat.mjs` now recognises the bootstrap and local renderer without hard-coded minifier names. It checks DOM hooks across the JS linked by `zwork.html`, without requiring a specific chunk prefix. Updated the AutoClaw revision and reference version in `app/server/install.mjs` and recorded the update workflow in the docs.
- **Verified:** 2.6.1 originally reported `autoclaw-view` after `.loadFile(E,{query:S})` changed to `.loadFile(k,{query:w})`. The installed files now pass `status` and `check`. A temporary 2.6.1 copy passed apply, repeat apply and exact restore. A fixture with a different version, variable names and split JS bundles passed reapply with saved RTL, Vazirmatn and fit layout. An ambiguous bootstrap, wrong module, missing hook and unreferenced bundle were rejected.
- **Open / not verified:** live appearance in AutoClaw 2.6.1. The installed app was read for compatibility and the user can apply r3 from the panel.

## 2026-11-28 · Claude (Claude Code, Sonnet 5.5) · Preview showed the Windows default instead of IRANYekan Web
- **Harness / revision:** none (panel/server only).
- **Cause:** the live preview used the Windows copy of IRANYekanWeb. The owner's browser was started before the first-run font install and browsers read the system font list only at start, so the stack fell through to `system-ui`.
  I had diagnosed this earlier but only added a footer hint instead of removing the dependency; that was the wrong fix.
- **Changed:** `server.mjs` serves the owner's `app/fonts/iranyekan/*.ttf` to the local panel as `@font-face "IRANYekanWeb"` (routes + generated `/fonts.css`, weight from the file name); the footer restart hint, its
  strings and `systemFamilies` were removed. Still not in the catalog and never embedded in patches. If the folder is deleted before publishing, the panel simply falls back to the Windows font.
- **Verified:** in the built-in browser, which also started before the install and could not see the font (canvas probe false before): after the change the probe is true, the stack starts with `IRANYekanWeb`, the preview is drawn in
  IRANYekan Web (screenshot). Not verified in the owner's own Chrome.

## 2026-11-28 · Claude (Claude Code, Sonnet 5.5) · IRANYekanWeb is the font of the "IRANYekan" option
- **Harness / revision:** all patch harnesses and the Claude snippet embed `renderer.js`; its font stack changed. **No `patchRevision` bump** (same reasoning as the TTF change): on a machine that has only the installed
  `IRANYekanWeb` family the old and the new stack resolve to the same font, so already patched apps behave identically; the new stack reaches an app the next time its patch is re-applied (`check` builds it today).
- **Changed:** `app/inject/renderer.js`: the IRANYekan option now starts with `"IRANYekanWeb"` (`"IRANYekan", "IranYekan", "Iran Yekan", "IRANYekanX"` stay as fallbacks only); the option is labelled
  "IRANYekan Web" / "ایران‌یکان وب" (panel, catalog, `font-options.js`); T3 Code step 2 names IRANYekanWeb. The owner's screenshot shows IRANYekanWeb in a Windows app's font list, confirming the installed family name.
- **Verified:** the Claude snippet generated for `font: iranyekan` carries `"IRANYekanWeb", "IRANYekan"`; `check` passes for the patch harnesses (patched QwenWork build +203 bytes).
- **Open:** apps that were running before the first-run font install must be restarted to see the font (not re-tested per app).

## 2026-11-28 · Claude (Claude Code, Sonnet 5.5) · IRANYekan: why it looked "not installed", import UI removed
- **Harness / revision:** none (panel/server; patch output unchanged — `app/inject` was not touched, its dead `privateFaces` branch stays harmless).
- **Finding:** the eight IRANYekan TTFs **were** installed on the first run (registry values + files, family `IRANYekanWeb`, plus weight families Thin…ExtraBlack). The owner's Chrome had been running since before the
  install, and Chromium reads the Windows font list only at start, so it could not see any newly installed font (checked: a long-running Chromium sees none of the new fonts; a fresh headless Chrome sees IRANYekanWeb in all weights).
  The panel's "add licensed IRANYekan files" box made it look as if nothing had been installed.
- **Changed:** removed the whole IRANYekan import feature (UI block, JS, `/api/iranyekan` GET/POST, `importPrivateFonts`/`getPrivateFonts`, `iranyekan.json`, six `iranyekan.*` and five error strings);
  `fonts.mjs` reports `systemFamilies` and the footer adds "restart your browser" only when the page cannot see `IRANYekanWeb`; Codex theme family name `IRANYekan` → `IRANYekanWeb` (the installed family);
  the Claude snippet no longer special-cases IRANYekan. Docs updated.
- **Verified:** probes in the built-in browser and in a fresh headless Chrome (above). **Not verified:** the new footer hint was not seen in the owner's browser; whether the Codex theme with `IRANYekanWeb` renders in Codex.
- **Open:** a user who owns the commercial "IRANYekan" (non-Web) family instead would need the name `IRANYekan`; the renderer fallback list still contains it, the Codex theme does not.

## 2026-11-28 · Claude (Claude Code, Sonnet 5.5) · Panel themes: icon button with four modes
- **Harness / revision:** none (panel only).
- **Changed:** header icon button cycling system → light → dark → reading (sun / moon / monitor / book icons, label and tooltip in the active language); `panel.css` palette moved to tokens
  (`light-dark()`, sepia override for reading), accent tints now derived per harness (fixes card chips that were all tinted with the default green), dark-aware heroes for the three light-brand harnesses
  and a light accent for T3 Code on dark; `state.mjs` / `server.mjs` store `theme` next to `language` and inject `lang`/`dir`/`data-theme` into `index.html`; en/fa strings; `verify-docs` knows the new keys.
- **Verified:** in a browser: the cycle order and persistence (server prefs and injected `<html>` tag), home page in system(dark)/light/reading, Claude and T3 Code pages in dark, Persian/RTL in reading mode.
  Not checked: dark/reading on every harness page, forced-colors / high-contrast mode, Safari/Firefox (`light-dark()` needs Chrome 123, Firefox 120 or Safari 17.5+).
- **Open:** the reading palette was tuned by eye only; contrast ratios were not measured.

## 2026-11-28 · Claude (Claude Code, Sonnet 5.5) · Fonts: TTF migration, first-run per-user installation with fingerprint
- **Harness / revision:** all patchable harnesses embed different font assets now (woff2 → TTF, about +1.4 MB per patch; Claude snippet 162 KB → 336 KB). **No `patchRevision` bump:** behaviour is identical and
  already patched apps keep their embedded assets; re-applying is optional. (Decision recorded here on purpose; bump if a future change makes the old assets incompatible.)
- **Changed:** the owner replaced all fonts with TTF and flattened the folders; I synchronised `app/inject/font-catalog.json` (paths, `.ttf`), **restored the 15 licence files** (OFL.txt / LICENSE) that had disappeared in
  that move (copied from the pre-restructure backup), made the panel's @font-face rules generated (`/fonts.css`), added mime types, and wrote `app/server/fonts.mjs`: per-user install of every font under
  `app/fonts` on first run, fingerprint file `app/fonts/.installed-fonts.json`, self-healing, API (`/api/fonts`, `/api/fonts-install`), CLI (`fonts status|install|reinstall|uninstall`), panel footer status.
  `verify-docs` now checks catalog ↔ files ↔ licences and warns about the proprietary IRANYekan folder and the per-machine fingerprint. T3 Code wording corrected from the owner's screenshots.
- **Verified:** installer tested first against a scratch destination and a scratch registry key (install, no-op, self-heal after deleting a file, uninstall), then run for real: 30 fonts registered, Vazirmatn/Shabnam/Sahel/Samim/Estedad
  and `IRANYekanWeb` are visible to Windows apps; second run is a no-op. All `check` commands still pass. The panel footer was not visually re-checked in a browser.
- **Open / not verified:** apps that were open when the fonts were installed need a restart (not re-tested per app); Windows older than 10 1809 does not honour per-user fonts; the proprietary `iranyekan` folder ships in the project
  folder until the owner removes it before publishing.

## 2026-11-28 · Claude (Claude Code, Sonnet 5.5) · New harness: T3 Code (kind `builtin`)
- **Harness / revision:** t3code (new, no patch revision; tested 0.1.12)
- **Changed:** `app/harnesses/t3code/t3code.mjs` (detection + launch), registry entry and `RTL_ES_T3CODE_DIR` in `app/server/{install,discovery}.mjs`, new panel kind `builtin`
  (featured first card with a "No patch needed" ribbon, black/white theme, callout with four steps, solo layout without settings form/preview),
  en/fa strings, `docs/harnesses/t3code.md`, overview and architecture docs.
- **Verified:** `status` and `check` on the owner's machine (0.1.12 found in `%LOCALAPPDATA%Programs	3code`); read the app's client bundle to confirm the Appearance settings it offers
  (fonts, font sizes, chat width, themes). The panel text only claims what was verified: "the only harness in this panel with all of these built in", not "the only one on the market".
- **Open / not verified:** Persian rendering inside T3 Code (no explicit direction setting found; the markdown renderer sets `dir` per block, inferred); the exact labels in the running app; only the Beta exe name is registered.

## 2026-11-27 · Claude (Claude Code, Sonnet 5.5) · Restructure, new panel UI, i18n, documentation system
- **Harness / revision:** no patch output changed except qwenwork r4 → r5 (see next entry). Patched archives built from the new
  layout are byte-identical to the old ones (`check --harness qwenwork` still gives 452 588 342 bytes).
- **Changed:**
  - Layout: root now holds only `Start-RTL-Panel.cmd`, `Help.txt` and folders. Code moved to `app/{server,harnesses,inject,panel,fonts,tools}`,
    docs to `docs/`, old zips to `archive/snapshots/`. `install.mjs` copies patch assets from the new locations but keeps the flat in-archive layout.
    Removed `offline-fonts.js` (1.3 MB generated file used only for opening `panel.html` from disk) — opening the panel from disk now shows a "start the panel" note.
  - Panel UI: home screen is a grid of harness cards (icon, kind, live install status) instead of a hidden dropdown; each harness has
    its own theme (accent, hero, preview window styled like the app) and original simplified icons; quick-switch tab bar; hash routing.
  - i18n: panel defaults to English; Persian included; language menu is always visible in the header; adding a language = one JSON file
    (`docs/TRANSLATING.md`). Server persists the choice (`panel-preferences.json`, `/api/preferences`, `/api/harnesses`).
  - Docs: this documentation set, mandatory bookkeeping rules, per-harness pages with version matrices, `LEGACY-APPROACHES.md`,
    frozen experiments in `archive/legacy/`, `app/tools/verify-docs.mjs`.
  - Archive hygiene: removed the third-party "AI RTL" plugin files that a helper had copied into `archive/legacy` (licence forbids redistribution;
    our own `NOTES.md` stays); named the Claude harness page `claude-desktop.md` so tools do not auto-load it as `CLAUDE.md`.
  - Registry: added `kind` (`patch` / `snippet` / `native` / `diagnostics`) to every harness in `install.mjs`.
- **Delegated:** two helper subagents (legacy-material research → `docs/LEGACY-APPROACHES.md` + `archive/legacy/`; per-harness pages → `docs/harnesses/`).
  Their output was spot-checked, not independently re-derived.
- **Verified:** `check` for antigravity, deepseek, qwenwork, autoclaw, claude, codex and `status` for kimi all pass after the move;
  panel loaded in a browser (home grid, QwenWork page, English and Persian/RTL layout, language switch). Not visually re-checked inside the
  harness apps themselves.
- **Open / not verified:** Persian copy of some new strings was written by the agent (review by a native speaker welcome); real vendor icons are not
  used (trademark), the marks are stylised look-alikes; the panel was tested in the built-in browser only.

## 2026-11-27 · Claude (Claude Code, Sonnet 5.5) · QwenWork r5: sidebar task titles in Projects and Pinned
- **Harness / revision:** qwenwork r4 → r5
- **Changed:** `app/harnesses/qwenwork/qwenwork-chat.css` (the title selector was limited to `[data-section-id="none"]`, i.e. the Recent list;
  every task row uses one component and only the section id differs: `__pinned_section__`, `__projects_section__`, `none`),
  `app/server/install.mjs` (patchRevision 5).
- **Verified:** read the renderer bundle (`App-*.js`) to confirm the shared row component and `data-slot="list-label-text"`; `check` passes.
  The owner applied r5 through the panel at 23:22 the same day (app.asar timestamp, size matches the in-memory build).
  Not yet confirmed by eye that the "Projects" rows now use Vazirmatn.
- **Open:** project names (`[data-project-id]` rows) are intentionally unchanged.

## 2026-11-27 · Claude (Claude Code, Sonnet 5.5) · Why Codex Desktop cannot be patched; leftover QwenWork test folder
- **Harness / revision:** codex (no revision; native theme)
- **Changed:** documentation only (`PROJECT-CHAT-HISTORY.md` section on Codex, now also `docs/harnesses/codex.md`). Deleted the stale 1.04 GB test copy
  `qwenwork-test-jS7tHb` after confirming it was unreferenced.
- **Verified (read-only, on 26.1120.6357.0):** ASAR-integrity and only-load-from-asar fuses are on (in `chrome.dll`, OWL runtime); `ChatGPT.exe` embeds
  the SHA-256 of the `app.asar` header; WindowsApps ACLs deny writes even to Administrators; Store-signed MSIX with versioned folder.
- **Open:** launching with `--remote-debugging-port` and injecting CSS over CDP is untested.

## 2026-11-20 → 2026-11-24 · Codex (OpenAI Codex/ChatGPT agent, inferred) · Original build of the panel and all harness integrations
- **Harness / revision (state at 2026-11-27):** antigravity r3, deepseek r4, qwenwork r4, autoclaw r2, claude snippet r3, codex native theme,
  kimi diagnostics. Per-revision attribution is not recorded anywhere.
- **Changed:** everything in the first version of the project: local panel, discovery (MSIX/registry/shortcuts), ASAR reader/appender with
  SHA-256 backups and locking, injected hook + renderer (per-paragraph bidi detection, responsive width, bundled Persian fonts),
  harness compat modules, Claude snippet generator, Codex theme rewriter, Kimi diagnostics, Persian README and history.
- **Verified (per the history):** Antigravity 2.34.0 and DeepSeek 0.2.2-rc.3 install/restore on test copies; QwenWork and AutoClaw
  patches installed with verified backups; details and screenshots in [PROJECT-CHAT-HISTORY.md](PROJECT-CHAT-HISTORY.md).
- **Open (as recorded then):** visual confirmation of the latest QwenWork and AutoClaw builds, Claude/Codex real-chat checks, Kimi Work has no known route.
