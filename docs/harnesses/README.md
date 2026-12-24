# Harness pages (overview)

One page per supported app ("harness"). Each page has the same six sections: **Identity**, **Version matrix**,
**How it works today**, **Legacy and history**, **If a new version breaks it**, **Known limits and open items**.
Read the page of the app you are about to touch *before* you change anything, and add a row to its Version matrix
afterwards. The rules are in [../CONTRIBUTING-AGENTS.md](../CONTRIBUTING-AGENTS.md); the generic pipeline is in
[../ARCHITECTURE.md](../ARCHITECTURE.md); older techniques are in [../LEGACY-APPROACHES.md](../LEGACY-APPROACHES.md);
the Persian project history is [../PROJECT-CHAT-HISTORY.md](../PROJECT-CHAT-HISTORY.md).

Written 2026-11-27 by Claude (Claude Code, Sonnet 5.5) from the code, the history, and read-only inspection of the
owner's installed apps. Nothing was launched or modified.

## Harness matrix (state on the owner's machine, 2026-11-27)

| Harness (id) | Kind | Registry: current rev / `testedVersion` | Installed on 2026-11-27 | Status (seen 2026-11-27) | Page |
|---|---|---|---|---|---|
| T3 Code (`t3code`) | `builtin` (the app's own Appearance settings) | none / 0.1.12 | 0.1.12 (Beta, `%LOCALAPPDATA%Programs	3code`) | state `builtin`, `check` passes; nothing is patched; not visually verified | [t3code.md](t3code.md) |
| Hermes Agent (`hermes`) | DevTools snippet and local Desktop plugin | r2 / MSIX 2026.8388.516.0 | 1.0.5 (MSIX 2026.8388.516.0) | Snippet check passes for the installed build | [hermes.md](hermes.md) |
| Antigravity (`antigravity`) | `patch` (asar) | r5 / 2.43.1 | 2.43.1 (width now native in app) | `ready`, `check` passes, r5 removes width override | [antigravity.md](antigravity.md) |
| DeepSeek Harness (`deepseek`) | `patch` (asar) | r5 / 0.3.0-rc.2 | 0.3.0-rc.2 | `ready`, `check` passes | [deepseek.md](deepseek.md) |
| QwenWork (`qwenwork`) | `patch` (asar, needs admin) | r7 / 2.1.0 | 2.1.0 (build folder 2.1.0-26120204) | r6 installed, r7 available in the panel, `check` passes | [qwenwork.md](qwenwork.md) |
| OpenCode Desktop (`opencode`) | `patch` (asar) | r1 / 2.4.5 | 2.4.5 (2026-12-07) | `ready`, `check` passes | [opencode.md](opencode.md) |
| Cursor (`cursor`) | `patch` (workbench window hook) | r1 / 3.32.24 | 3.32.24 (2026-12-08) | `ready`, `check` passes | [cursor.md](cursor.md) |
| Kiro (`kiro`) | `patch` (bundled chat extension hook) | r1 / 1.4.178 | 1.4.178 (2026-12-08) | `ready`, `check` passes | [kiro.md](kiro.md) |
| Vibe (`vibe`) | `patch` (ASAR and executable header checksum) | r2 / 1.13.0 | 1.13.0 (2026-12-19) | Owner tested the patch in Vibe and confirmed it works. Restore verified on a copy. | [vibe.md](vibe.md) |
| Accio Work (`accio`) | `patch` (active build ASAR and executable header checksum) | r2 / 0.42.1 | 0.42.1 (2026-12-22) | r2 fixes fill width in the transcript and composer. | [accio.md](accio.md) |
| Craft Anything (`craftanything`) | `diagnostics` (native egui) | none / 0.6.1 | 0.6.1 (2026-12-08) | Windows executable and version verified, appearance patch unavailable | [craftanything.md](craftanything.md) |
| AutoClaw (`autoclaw`) | `patch` (unpacked file) | r3 / 2.6.1 | 2.6.1 (2026-11-30) | `ready`, `check` passes, apply and restore tested on a copy | [autoclaw.md](autoclaw.md) |
| Kimi Desktop (`kimi`) | `diagnostics` | none / 3.2.28 | 3.2.28 | `unsupported`, reason `archive-protected`; no appearance support | [kimi.md](kimi.md) |
| Gemini Desktop (`gemini`) | `diagnostics` and Chrome web-app setup | none / 1.24.1 | 1.24.1 (2026-12-04) | Desktop `archive-protected`, Gemini Web setup in the panel | [gemini.md](gemini.md) |
| WorkBuddy AI (`workbuddy`) | `snippet` (DevTools) | r2 / 5.12.5 | 5.12.5 (2026-12-17) | Compatibility check, explicit profiling preference and appearance snippet | [workbuddy.md](workbuddy.md) |
| Claude Desktop (`claude`) | `snippet` (DevTools) | r4 / 18.35363.2.0 | 18.35363.2.0 (MSIX) | `check` passes for Chat, Cowork and Code | [claude-desktop.md](claude-desktop.md) |
| Codex Desktop (`codex`) | `native` (Appearance theme) | none / 26.1117.4957.0 | 26.1120.6357.0 (MSIX, OWL runtime) | state `native`, `check` passes; cannot be file-patched | [codex.md](codex.md) |

`testedVersion` and `patchRevision` live in `app/server/install.mjs` ([registry](../../app/server/install.mjs)). The
"installed" column comes from `node app/server/server.mjs status --harness <id>` run on 2026-11-27 (seen).

## Attribution in the version matrices

Rows dated before 2026-11-27 are attributed to `Codex (OpenAI Codex/ChatGPT agent, inferred from chat-history links)`.
**This attribution is inferred**: the working history originally referenced its screenshots in ChatGPT/Codex library files
(personal archive links removed from the public copy), but it does not say
which agent wrote which revision, so earlier revisions are credited as a group. Rows for work done on 2026-11-27 name
`Claude (Claude Code, Sonnet 5.5)`. Dates for older rows come from the history (2026-11-20 to 2026-11-24) or, when the
history is silent, from file modification times on disk or inside the snapshot zips in
[../../archive/snapshots/](../../archive/snapshots/); the note column says which. Where a revision number is not recorded
anywhere, there is no row (a note under the table says so).

Evidence tags used on the pages: **(seen)** read in a file or a command output on 2026-11-27, **(inferred)** my reading between
the lines, **(unverified)** not checked. "Visually verified" means someone looked at the running app; `check` only builds the
patched archive in memory and never opens the app.

## What all patchable harnesses share

- One in-app engine: `app/inject/electron-hook.cjs` (main process: attaches to the trusted window, `insertCSS` once per document,
  then `executeJavaScriptInIsolatedWorld(1977, ...)`), `app/inject/renderer.js` (direction, font, width variables) and a
  stylesheet (`app/inject/chat.css` for Antigravity, `app/harnesses/<id>/*-chat.css` for the others).
  Files: [electron-hook.cjs](../../app/inject/electron-hook.cjs), [renderer.js](../../app/inject/renderer.js),
  [config.cjs](../../app/inject/config.cjs), [chat.css](../../app/inject/chat.css).
- Direction (`renderer.js` `detect()`): URLs and `C:\` paths are removed; the first strong letter decides; if the first letter is
  Latin the paragraph is still RTL when it has at least 4 RTL letters and RTL >= 0.7 x Latin. Lists, tables, quotes and alerts get one
  direction for the whole group; `li` follows its list. The result is written as `data-rtl-es-dir="rtl|ltr"` (not the `dir`
  attribute) and the CSS applies `direction`, `text-align` and `unicode-bidi: isolate`. Code, KaTeX, mermaid, buttons and SVG are
  skipped (`ignore` list). A `MutationObserver` plus `requestAnimationFrame` re-tags streaming text.
- Font: `FontFace("RTL ES <id>", base64 TTF)` is added to `document.fonts`; the CSS variable `--rtl-es-font` (on `<html>`) is used as
  `font-family: var(--rtl-es-font) !important` on the harness-specific targets. Size and line height: `--rtl-es-size`,
  `--rtl-es-leading`. Fonts come from [app/fonts](../../app/fonts) via [font-catalog.json](../../app/inject/font-catalog.json).
- Width: `--rtl-es-width` is `100%` in `fit` mode and `<width>px` in `wide` mode, with `data-rtl-es-layout` on `<html>`; each
  stylesheet maps it onto the app's own width variable or `max-width` rules.
- Settings: `normalize()` in `config.cjs` (defaults: auto direction, `vazirmatn`, 15 px, line height 1.85, `wide`, 1080 px).

## Protection state of each executable (seen 2026-11-27, Electron fuses)

Fuses were read from the binary by searching for the Electron fuse sentinel (same method as `embeddingDisabled()` in
`install.mjs`). `1` = enabled.

| Harness | Where the fuses are | EnableEmbeddedAsarIntegrityValidation | OnlyLoadAppFromAsar | RunAsNode | NodeOptions env | `--inspect` args | File patch possible |
|---|---|---|---|---|---|---|---|
| T3 Code 0.1.12 | `T3 Code (Beta).exe` | 0 | 0 | 1 | 1 | 1 | possible, but not needed (the app has the options) |
| Antigravity 2.35.2 | `Antigravity.exe` | 0 | 0 | 1 | 1 | 1 | yes (done) |
| DeepSeek 0.2.2-rc.5 | `DeepSeek Harness.exe` | 0 | 0 | 1 | 1 | 1 | yes (done) |
| QwenWork 2.0.0 | `QwenWork.exe` (8-fuse wire) | 0 | 0 | 1 | 1 | 1 | yes, needs admin (done) |
| AutoClaw 2.5.3 | `AutoClaw2.exe` | 0 | 0 | 1 | 1 | 1 | yes (done; unpacked app folder) |
| Kimi 3.2.28 | `Kimi.exe` | 1 | 1 | 1 | 0 | 0 | no |
| Claude 6.28899.6.0 | `Claude.exe` | 1 | 1 | 0 | 0 | 0 | no (and not needed, UI is remote) |
| Codex 26.1120.6357.0 | `chrome.dll` (not the exe) | 1 | 1 | 0 | 0 | 0 | no, several independent reasons |

## Cross-cutting findings from 2026-11-27 (read before bumping revisions)

- **`needsUpgrade` only compares revision numbers.** The DeepSeek install made on 2026-11-22 (r4) contains older
  `renderer.js` (8 391 B vs 8 445 B), `electron-hook.cjs` (3 677 B vs 4 423 B) and `config.cjs` (1 370 B vs 1 471 B) than the
  current sources, because those files were edited later on 2026-11-22/23 without a revision bump (seen, SHA-256 comparison).
  A line diff shows the extra code is only the `profile` parameter added for QwenWork/AutoClaw/Claude and the Codex font-size
  range, so DeepSeek behaviour is the same (seen). The other three patched installs are byte-identical to the current sources.
  Consequence: re-applying DeepSeek would change bytes although the revision stays r4; decide on a bump only if DeepSeek-relevant
  engine code changes. See [deepseek.md](deepseek.md).
- Antigravity can reject a new major version at the version check in `install.mjs`. QwenWork r6 and AutoClaw r3 accept numeric releases with optional suffixes and verify the bootstrap and renderer across rebuilds.
- **A restore does not delete extra files.** AutoClaw writes a revision-named folder (`dist/rtl-es-autoclaw-r2`) next to the app;
  the stale `dist/rtl-es-autoclaw-r1` folder from the first revision is still on disk (1.2 MB, seen). See [autoclaw.md](autoclaw.md).
- **Selectors for Antigravity's Hub UI cannot be checked statically**: none of the CSS/DOM hook strings tried occurs in the app's
  `app.asar` or in `resources\bin\language_server.exe` (the UI is served at runtime, inferred). See [antigravity.md](antigravity.md).

## Evidence timeline (file times, local time of the owner's machine)

| Date | What is on disk or in the history |
|---|---|
| 2026-11-20 to 21 | RTL ES V1 Antigravity prototype (revision 2, validated 2.33.0 and 2.34.0) |
| 2026-11-21 | DeepSeek rc.5 first patched (backup 02:56) |
| 2026-11-22 | Snapshot zip 16:02 already has Antigravity r3 and DeepSeek r4; DeepSeek r4 applied 16:11; Claude snippet and Codex theme code written (17:31 to 18:42) |
| 2026-11-23 | QwenWork first real patch 20:31, r4 in snapshot 22:18; AutoClaw r1 hook 23:24, r2 23:33 |
| 2026-11-24 | Kimi 3.2.28 installed 00:34; Kimi diagnostics snapshot 00:39; Claude 6.28899.6.0 package files |
| 2026-11-25 | Antigravity updated to 2.35.2 (files 01:23) and re-patched r3 at 23:19; Codex 26.1120.6357.0 package files |
| 2026-11-27 | QwenWork r5 applied 23:22; these pages written |

## Before you finish any harness change

```powershell
node app/server/server.mjs status --harness <id>
node app/server/server.mjs check  --harness <id>
node app/tools/verify-docs.mjs
```

Then: matrix row on the harness page, an entry at the top of [../AGENT-LOG.md](../AGENT-LOG.md), `testedVersion` / `patchRevision`
in `install.mjs` if they changed, and an honest statement of what you verified visually.
