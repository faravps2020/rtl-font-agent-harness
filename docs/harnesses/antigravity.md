# Antigravity (Desktop Hub)

Delivery kind `patch`: the panel appends a hook and assets to `resources\app.asar`. This is the oldest harness and the ancestor of
the whole project. Overview of all harnesses: [README.md](README.md). Rules for edits: [../CONTRIBUTING-AGENTS.md](../CONTRIBUTING-AGENTS.md).

## Identity

| Field | Value |
|---|---|
| Product / registry id | Antigravity Desktop, "Windows Desktop Hub" profile / `antigravity` |
| Delivery kind | `patch` (asar append + one edited file) |
| Executable | `Antigravity.exe` |
| Package name, entry | `antigravity`, `main: dist/main.js`; accepted versions `/^2\.\d+\.\d+/` |
| Hook target / archive folder | `dist/utils.js` / `dist/rtl-es/` |
| Install location (seen) | `%LOCALAPPDATA%\Programs\antigravity` (per-user installer: `Uninstall Antigravity.exe`, `app-update.yml`) |
| Discovery | override `RTL_ES_INSTALL_DIR`, remembered path, running process, registry (App Paths, Uninstall keys), shortcuts, then `%LOCALAPPDATA%\Programs\antigravity`, `...\Google\Antigravity`, `Program Files` ([discovery.mjs](../../app/server/discovery.mjs)) |
| Fuses / ASAR integrity | `Antigravity.exe`: EnableEmbeddedAsarIntegrityValidation = 0, OnlyLoadAppFromAsar = 0 (seen). `install()` refuses with `archive-protected` if the fuse is on |
| Admin rights | not needed (per-user folder); the panel only needs write access to `resources\` |
| `patchRevision` / `testedVersion` | **5** / `2.43.1` ([install.mjs](../../app/server/install.mjs)) |
| Installed 2026-11-27 (seen) | **2.35.2**, patch **r3** (`patch.json`: `appVersion 2.35.2`, `revision 3`), backup `resources\app.asar.rtl-es-e0571155...b2d0.bak`, verified |
| Sizes (seen) | original `app.asar` 6 729 546 B, patched 7 864 864 B (fonts included); limit for non-QwenWork harnesses is 256 MiB |
| Settings file read at run time | `resources\rtl-es-settings.json` (copy of the panel's `antigravity-settings.json`) |

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 2.43.1 | r5 | asar patch + electron-hook (width left to Antigravity) | Gemini (Gemini Helium) | 2026-12-24 | Antigravity added native `Narrow`, `Default`, `Wide`, and `Fill` conversation width options. Removed the panel Chat width control, removed the `--max-conversation-width` rules from `app/inject/chat.css`, passed `{ harness: "antigravity" }` to `electron-hook.cjs`, and forced `layout: "original"` in config/runtime so width is untouched. Verified with `check`, unit tests, and temp-copy install/restore; not yet visually verified on the live app. |
| 2.40.0 | r4 | ASAR patch + verified loopback protocol | Codex (GPT-6) | 2026-12-12 | The vendor moved the local Hub from HTTPS to HTTP. `check` passed on the installed archive. Auto-reapply and restore passed on a temporary copy. Superseded by r5. |
| 2.35.2 | r3 | asar patch + electron-hook | Codex (OpenAI Codex/ChatGPT agent, inferred from chat-history links) | 2026-11-25 | Active on owner's machine. App update to 2.35.2 (files dated 01:23) replaced the archive; patched `app.asar` and its backup were written 23:19 (file times, seen). `hub-compat.mjs` is unchanged since V1, so no code change was needed for 2.35.2. Re-checked read-only on 2026-11-27 by Claude: `status` installed, backup verified, `check` passes. Not visually verified on 2.35.2 (the history records none) |
| 2.34.0 | r3 | asar patch + electron-hook | Codex (OpenAI Codex/ChatGPT agent, inferred from chat-history links) | 2026-11-22 | `testedVersion`. The snapshot zip of 2026-11-22 16:02 already has `testedVersion 2.34.0`, `patchRevision 3` (seen). History: install and restore tried on a test copy. Superseded on the owner's machine by the 2.35.2 update |
| 2.34.0 | r2 | asar patch + electron-hook (RTL ES V1 prototype) | Codex (OpenAI Codex/ChatGPT agent, inferred from chat-history links) | 2026-11-21 | First panel, [archive/legacy/antigravity-rtl-es-v1](../../archive/legacy/antigravity-rtl-es-v1/) (`patchRevision = 2`). V1 era is 2026-11-20 to 21; date is the latest V1 file times. Superseded by r3 |
| 2.33.0 | r2 | asar patch + electron-hook (RTL ES V1 prototype) | Codex (OpenAI Codex/ChatGPT agent, inferred from chat-history links) | 2026-11-21 | Named as validated in the V1 README (seen); no other record of that run. Superseded |

What r2 to r3 changed is not itemised anywhere. Comparing V1 with today's engine (seen): `patch.json` gained a `harness` field,
`electron-hook.cjs` and `renderer.js` were generalised for other apps (`getOrigin`, profile, private IRANYekan faces,
font swap by name and weight, extra `ignore` selectors), `hub-compat.mjs` and `chat.css` are byte-identical to V1.

## How it works today

**Hook placement.** [hub-compat.mjs](../../app/harnesses/antigravity/hub-compat.mjs) finds the single top-level `createWindow` in
`dist/utils.js` and inserts, right after the `getHubWebContents` binding, a `try` block that calls
`require("./rtl-es/electron-hook.cjs")(hubContents, () => require("./languageServer").getLsPort(), "", undefined, "http:", { harness: "antigravity" })` (protocol verified from `dist/constants.js` at patch time; variable name `hubContents` seen in the installed archive). The hook attaches before the first load and does not replace app navigation.

**Runtime** ([electron-hook.cjs](../../app/inject/electron-hook.cjs)). On every `dom-ready` the hook checks the exact `127.0.0.1` origin,
the current `getLsPort()` port and the `http:` or `https:` protocol verified in `dist/constants.js` when the patch was built. It calls
`insertCSS(chat.css, {cssOrigin: 'user'})` once per document, then
`executeJavaScriptInIsolatedWorld(1977, ...)` with `rtlEsApply(settings, fontFaces)`. Settings are read from `resources\rtl-es-settings.json`
and polled every 1 s with `fs.watchFile`, so Save in the panel updates open chats without a restart.

**Direction** ([renderer.js](../../app/inject/renderer.js)). Default (non-profile) targets, all inside the three chat roots
`[data-testid="conversation-view"]`, `[data-testid="subagent-tab-conversation"]`, `[data-testid="side-question-tab-conversation"]`:

- assistant text: `[data-markdown-root], [data-markdown-virtualized]` and their `p, h1-h6, ul, ol, li, blockquote, .markdown-alert, table, th, td`;
- user bubble: `[data-testid="user-message-content"] [data-quotable]`;
- composer: `[data-testid="agent-input-box"], [data-agent-composer-root]` containing `[data-lexical-editor]` or `textarea[aria-multiline="true"]`.

Each target gets `data-rtl-es-dir="rtl|ltr"` from `detect()` (rules in [README.md](README.md#what-all-patchable-harnesses-share));
[chat.css](../../app/inject/chat.css) turns it into `direction`, `text-align: start`, `unicode-bidi: isolate`. Code (`pre, code, kbd, samp,
.code-block, .monaco-editor`) is forced `direction: ltr; text-align: left` and a monospace font. Lists get `padding-inline-start: 1.65em`.

**Font.** Base64 TTF (woff2 until 2026-11-28) is registered as `FontFace("RTL ES <preset>")`; `--rtl-es-font` is set on `<html>`; the CSS applies
`font-family: var(--rtl-es-font) !important` to the markdown roots, the user bubble and the composer (only when `data-rtl-es-font` is set),
and `font-size/line-height` from `--rtl-es-size` / `--rtl-es-leading`. No network access.

**Conversation width.** Managed natively inside Antigravity under `Settings → Appearance → Advanced Settings → Chat Layout → Conversation width`
(`Narrow`, `Default`, `Wide`, `Fill`). Starting with r5, the panel hides the Chat width controls and shows a notice pointing to that path.
`config.normalize(input, 'antigravity')` always forces `layout: 'original'` (both in the panel/server and at runtime via the `{ harness: "antigravity" }`
option passed to `electron-hook.cjs`), `renderer.js` removes `--rtl-es-width` and `data-rtl-es-layout` when `layout === 'original'`, and
[chat.css](../../app/inject/chat.css) contains no `--max-conversation-width` override. Images, video, `pre` and `.md-table-scroll` stay capped at
`max-inline-size: 100%` with horizontal scroll so wide content cannot overflow whichever width Antigravity selects.

**Anchors the inspector requires** (`inspectHub`):

| Reason code | Required text | File |
|---|---|---|
| `hub-origin` | One `exports.WINDOW_ORIGIN` literal for `http://127.0.0.1` or `https://127.0.0.1` | `dist/constants.js` |
| `hub-origin` | `/\bexports\s*\.\s*getLsPort\s*=\s*[$\w]+\s*;/` | `dist/languageServer.js` |
| `hub-window` | exactly one `/^(?:async[ \t]+)?function[ \t]+createWindow\s*\([^)]*\)\s*\{/gm`, closed by a line `}` at column 0 | `dist/utils.js` |
| `hub-contents` | exactly one `/^([ \t]+)(?:const\|let)\s+([a-z_$][\w$]*)\s*=\s*getHubWebContents\s*\(\s*[a-z_$][\w$]*\s*\)\s*;/gim` inside that function | `dist/utils.js` |
| `archive-protected` | fuse EnableEmbeddedAsarIntegrityValidation must be 0 (sentinel `dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX`, option index 4) | `Antigravity.exe` |

The package check also requires `package.json` `name: "antigravity"`, `main: dist/main.js`, version `/^2\.\d+\.\d+/`.

## Legacy and history

- **Removed in r5 (width override).** Prior to r5, `app/inject/chat.css` overrode `--max-conversation-width: var(--rtl-es-width) !important`
  and `[style*="max-width: max(30vw, var(--max-conversation-width"]` with `max-width: min(100%, var(--rtl-es-width)) !important` (`fit` = `100%`,
  `wide` = chosen pixel width). Antigravity added native `Narrow`, `Default`, `Wide`, and `Fill` options in `Settings → Appearance → Advanced Settings → Chat Layout → Conversation width`, so r5 removed the override and panel control to avoid conflicting with the app's own setting.
- **Origin.** The V1 panel (2026-11-20 to 21, validated 2.33.0 and 2.34.0) is archived in
  [archive/legacy/antigravity-rtl-es-v1](../../archive/legacy/antigravity-rtl-es-v1/); analysis in
  [LEGACY-APPROACHES 3.1](../LEGACY-APPROACHES.md#31-antigravity-rtl-es-v1-the-base-of-the-current-panel). V1 used the same anchors
  (`createWindow` + `getHubWebContents`), `data-rtl-es-dir`, `FontFace` and the `--max-conversation-width` override. It already had the
  Hub-only origin guard. The history (Persian) says: do not rely on entry points or navigation paths in new versions, they proved fragile;
  the hook attaches to the Hub `WebContents` instead.
- **2.34.0 to 2.35.2.** The app update on 2026-11-25 replaced `app.asar` (so the patch vanished and the panel showed "ready"). The same
  inspector accepted 2.35.2 without any change (seen: `check` passes; `hub-compat.mjs` identical to V1). The 2.34.0 archive no longer
  exists on disk (only the 2.35.2 original is backed up), so no diff of the two builds is possible. Whether the Hub DOM changed between
  the versions is **unknown**; the selectors above were written for 2.33.0/2.34.0 and are not re-verified on 2.35.2.
- **Older CSS-only tries.** `antigravity-rtl.css` (2026-06-06): a 182-byte probe that paints everything red, to test whether a stylesheet is
  read (outcome unknown) - [LEGACY 3.7](../LEGACY-APPROACHES.md#37-stylus-userstyles-and-the-antigravity-rtlcss-probe). The IDE-style
  Antigravity of that era may be a different product from today's Desktop Hub (inferred).
- **Old techniques that could be retried** if the `createWindow` anchor disappears:
  generic `app.on('web-contents-created', ...)` as QwenWork and AutoClaw use ([LEGACY 5.C item 1](../LEGACY-APPROACHES.md#c-the-anchor-moved-main-process-hook-cannot-be-placed),
  inferred and untested for this app); a DevTools snippet like Claude's (only if the Hub exposes DevTools: unverified); a user stylesheet or
  extension (LEGACY 3.7). HTML injection (LEGACY 3.2/3.3) does not apply: the Hub page is served by the language server, not from the asar.

## If a new version breaks it

1. `node app/server/server.mjs status --harness antigravity` then `check --harness antigravity`. Read the `state`, `reason`, `detail`.
2. Reason codes: `hub-origin` (`dist/constants.js` or `dist/languageServer.js` changed), `hub-window` (no unique top-level `createWindow`),
   `hub-contents` (no unique `getHubWebContents` binding), `archive-protected` (fuse turned on), or `unsupported` with
   "not a compatible Antigravity desktop build" (package name, `main`, or major version other than 2: the regex is `/^2\.\d+\.\d+/`).
3. Inspect the new archive with `readArchive` from [asar.mjs](../../app/server/asar.mjs). Check `exports.WINDOW_ORIGIN`,
   `exports.getLsPort`, the window factory in `dist/utils.js` and the call that returns the Hub `WebContents`.
4. If the patch installs but nothing changes: the selectors drifted. They cannot be grepped from the install (see limits), so inspect the
   running Hub (try the legacy route in 5.B of [LEGACY-APPROACHES](../LEGACY-APPROACHES.md#b-only-the-cssdom-hooks-changed-the-app-still-starts-and-the-patch-installs)):
   `data-testid` chat roots, `[data-markdown-root]`, `--max-conversation-width`. Prefer stable `data-*` attributes.
5. Validate: `check --harness antigravity` (in memory), then apply on a copy of the install folder in the OS temp directory, never first on
   the owner's live install without their go-ahead.
6. Bump `patchRevision` in `install.mjs` if the patch output changes; set `testedVersion` to the new version only after `check` passes and,
   ideally, a visual pass. Add a matrix row here, an entry in [../AGENT-LOG.md](../AGENT-LOG.md), update the Antigravity line in
   [PROJECT-CHAT-HISTORY.md](../PROJECT-CHAT-HISTORY.md) and the "validated" sentence in [README.fa.md](../README.fa.md).
7. If an update removed the patch and the panel reports `ready`, close Antigravity including the tray icon. Enable **Reapply automatically after updates** to let the running panel reapply verified patches after subsequent updates. **Apply settings** is available for immediate manual reapply.

## Known limits and open items

- **Not visually verified on 2.43.1** (static `check`, unit tests, and temp-copy install/restore only; the live Antigravity install was left untouched).
- **Selectors are carried over from 2.34.0 and cannot be checked statically**: none of `data-markdown-root`,
  `data-markdown-virtualized`, `conversation-view`, `user-message-content`, `agent-input-box`, `data-agent-composer-root`, `data-quotable`,
  `subagent-tab-conversation` appears in the 1 167 files of `app.asar` or in `resources\bin\language_server.exe` (seen 2026-11-27). The UI
  is served at runtime (inferred); checking needs a running Hub.
- The origin guard accepts the verified `http://127.0.0.1` or `https://127.0.0.1` loopback protocol since r4; a port-less or `localhost` origin would silently disable styling (no error shown).
- An app update removes the patch each time (auto-updater `app-update.yml` is present); the panel shows `ready` again.
- The revision number was not bumped for later engine edits (renderer 8 391 B to 8 445 B on 2026-11-22). The installed copy equals the
  current sources (seen, SHA-256), so there is no drift here, unlike [deepseek.md](deepseek.md).
- Untested ideas: generic `web-contents-created` hook; `--remote-debugging-port` injection (Electron fuse `--inspect` arguments is 1 on this
  build, Chromium flag behaviour unverified).
