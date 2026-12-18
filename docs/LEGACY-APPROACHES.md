# Legacy RTL / font / width approaches (and how to reuse them)

Written 2026-11-27 from the owner's older experiments (read-only; copies of the useful, non-private files are in
[`archive/legacy/`](../archive/legacy/README.md)).

**Why this exists.** Every harness (Antigravity, DeepSeek Harness, QwenWork, AutoClaw, Claude Desktop, Codex Desktop, Kimi) can
ship an update that breaks the current patch. The same three problems were solved before, in different eras and with
different mechanisms: make Persian text RTL, load a good Persian font, and let the chat column use the window width. An
older mechanism may become the right one again for a newer app version.

**Evidence tags used below**

- **(seen)**: I read it in a file. **(inferred)**: my reading between the lines, may be wrong.
- **(unverified)**: I could not check it. Nothing here was executed; no app was opened or modified.

**Current implementation, for orientation** (paths as of this writing; another agent was reorganising the root, so
`app\...` may move): `app\server\install.mjs` + `asar.mjs` (patch and restore), `app\inject\electron-hook.cjs` (main-process
attach), `app\inject\renderer.js` (direction detection + font/size/width variables), `app\inject\chat.css` and
`app\harnesses\<id>\*-chat.css` (rules), `app\harnesses\<id>\*-compat.mjs` (anchors and layout checks),
`docs\PROJECT-CHAT-HISTORY.md` (decisions and test notes, Persian).

---

## 1. Timeline (from file dates; the dates are file mtimes, not necessarily when the work was done)

| Date | Item |
|---|---|
| 2025-02 to 2025-05 | Stylus userstyles for web chats (`chat.deepseek.com`, `claude.ai`, ChatGPT, Gemini ...). Same period: Cursor core CSS edited (file dated 2025-04-25). |
| 2026-06-06 | `antigravity-rtl.css` probe in the Stylus desktop backup. |
| 2026-09-18 | Tampermonkey export (5 scripts: Gemini, Claude.ai, Qwen Chat, YouTube, DeepSeek web). |
| 2026-10-12 | Third-party "AI RTL" DeepSeek plugin build (the copy on disk was created 2026-11-21). |
| 2026-10-22 | DeepSeek RTL ES V1 `.bat` (v1.0.0 in the zip, v1.1.0 in the folder). |
| 2026-11-03 | DeepSeek `font-and-rtl rm1 v1` client plugin. |
| 2026-11-10 | DeepSeek RTL ES V2 plugin and V2.1 `.bat`. |
| 2026-11-20 to 22 | Antigravity RTL ES V1 panel, then a 58-file zip snapshot (22 Nov) that already contains DeepSeek support. This is the base of today's project. |

---

## 2. Comparison table

| Technique | Target app and version | Mechanism | RTL | Font | Responsive width | Install / restore | Status, why superseded |
|---|---|---|---|---|---|---|---|
| **Cursor core CSS edit** | Cursor (version not recorded; file dated 2025-04) | Edit `workbench.desktop.main.css` in the app folder | None found | None found | `--composer-max-width: unset` (stock now: `840px`) (inferred hand edit) | Manual edit; no restore tooling in the files | Fragile: file is replaced by every update; `product.json` checksums it (see 3.6). Only the width trick is of value. |
| **Stylus userstyles (web)** | `chat.deepseek.com` (Feb 2025), `claude.ai`, NotebookLM, others | Browser extension injects CSS per domain | Static `direction: rtl` on markdown classes, no detection | `@font-face` from raw.githubusercontent (Vazirmatn) | `width/max-width: 100% !important` on hashed classes | Toggle in extension | Web only, not the desktop apps. Hashed class names (`.dad65929`) break on every site build. |
| **`antigravity-rtl.css` probe** | Antigravity (era unknown, IDE-style, inferred) | Stylesheet file whose only rule paints all text red | None (test only) | None | None | Not documented | A "is my CSS file being read?" test; result unknown. |
| **Tampermonkey userscripts** | `gemini.google.com`, `claude.ai`, `chat.qwen.ai`, `chat.deepseek.com` (Sep 2026) | `GM_addStyle` + MutationObserver tagging in `requestAnimationFrame` batches | Detect Arabic-script in the first 80-120 chars (or any), tag element, CSS does the rest | `@font-face` / `@import` from jsDelivr (v33.003) or raw.githubusercontent | Not handled (Gemini script says "without changing page width") | Toggle in extension | Web only. Useful as DOM-selector notes for claude.ai, Qwen, DeepSeek web, Gemini. |
| **DeepSeek `font-and-rtl rm1 v1`** | DeepSeek Harness desktop (version not pinned; `@local/font-and-rtl` v1.0.0) | Cordis client plugin: `window.__ModuleLoader__.load`, React settings row in Settings | First strong letter, sets `dir` + `data-is-rtl`; CSS `unicode-bidi: plaintext` | Select box with 12 presets; only Vazirmatn is loaded (Google Fonts `<link>`), others must be installed in Windows | None | App's plugin system (`cordis.patch.yml`); settings in `localStorage` | Followed a week later by V2 (2026-11-10), which dropped fonts and says they belong to the app's theme plugin (reason for dropping is inferred). |
| **Third-party "AI RTL" plugin** | DeepSeek Harness desktop and web | Cordis client plugin (`dist\client.js`, 892 KB incl. jQuery) | 3 algorithms (word-count mix by default); IntersectionObserver for off-screen messages | Bundled Vazirmatn, class `AiRtlHarnessFont` | None seen | `github:ai-rtl/deepseek-harness-plugin` via Plugins > Install, or `dsh plugin --profile web add ...` | License "All Rights Reserved, personal use"; phones home for notices (3.5). Only studied, not reused. |
| **DeepSeek RTL ES V1 `.bat`** | DeepSeek Harness desktop; `@deepseek-ai/dsh-desktop` (version not pinned) | PowerShell payload inside the `.bat` rewrites `app.asar`: appends `dsh-rtl-v1.js/.css` and a `<script defer>` + `<link>` in the frontend `index.html` | Any Arabic-script letter in prose gives RTL, else LTR; marks roots, blocks, lists/tables separately | None ("Fonts are untouched") | None | Backup in `resources\dsh-rtl-backups\`, state `current.json`, SHA-256 checks; restore `.bat` | Followed by V2.1 (same idea, Node payload instead of PowerShell) and then by the panel. Direction only. |
| **DeepSeek RTL ES V2 / V2.1** | DeepSeek Harness desktop | V2: appended to `lib/preload-app.cjs`. V2.1: HTML injection like V1, installer runs under the app's own `.exe` with `ELECTRON_RUN_AS_NODE=1`. Also a plugin form (`plugin\`) | Any Arabic letter gives RTL; `dir`-less `data-dsh-rtl-es-direction` attribute | None ("owned by the theme plugin textFontFamily") | None | `app.asar.rtl-es-v2.<sha256>.bak` + marker comment; `apply / check / remove` | Superseded by the unified panel with a main-process hook (live settings, fonts, width). |
| **Antigravity RTL ES V1 panel** | Antigravity Desktop 2.x Hub, validated 2.33.0 and 2.34.0 | Appends `dist/rtl-es/*` to `app.asar`, patches `dist/utils.js` to call a hook that does `insertCSS` + `executeJavaScriptInIsolatedWorld` | Weighted detection per paragraph/list/table, `data-rtl-es-dir` + CSS | Embedded base64 woff2 via `FontFace` (Vazirmatn, Estedad, Samim) | CSS variable `--max-conversation-width` plus the inline-style override | Panel: backup `app.asar.rtl-es-<sha256>.bak`, lock file, marker `dist/rtl-es/patch.json` | **This is the ancestor of the current project**, not a rejected approach. |

---

## 3. The approaches in detail

### 3.1 Antigravity RTL ES V1 (the base of the current panel)

Files: `archive/legacy/antigravity-rtl-es-v1/`. `asar.mjs`, `chat.css`, `hub-compat.mjs` are byte-identical to the current
project files (hash comparison, seen). `install.mjs`, `electron-hook.cjs`, `renderer.js`, `config.cjs`, panel files and
`server.mjs` are earlier, single-harness versions. `settings.json` (direction auto, vazirmatn, 15 px, line-height 1.85,
layout fit, width 1080) shows the first defaults.

**Mechanism (seen).** `appendToArchive()` in `asar.mjs` appends new files to the end of `app.asar`'s data region and rewrites
the JSON header (4-byte aligned, SHA-256 per entry, 4 MB blocks). Added under `dist/rtl-es/`: `config.cjs`,
`electron-hook.cjs`, `renderer.js`, `chat.css`, the OFL texts and woff2 files, and `patch.json`
(`{appVersion, originalHash, revision}`). One existing file is edited: `dist/utils.js`.

**Anchors (seen).** `inspectHub()` refuses to patch unless all of these hold:

- `dist/constants.js` contains `exports.WINDOW_ORIGIN = "https://127.0.0.1";` and `dist/languageServer.js` exports `getLsPort`.
- `dist/utils.js` has exactly one top-level `function createWindow(...) {` whose body has exactly one
  `const|let X = getHubWebContents(Y);`. The hook is inserted right after that statement:

```js
try { if (X) { require("./rtl-es/electron-hook.cjs")(X, () => require("./languageServer").getLsPort()); } } catch (e) { console.warn(...) }
```

- `package.json` is `name: "antigravity"`, `main: "dist/main.js"`, version `2.x.y`.
- The exe's Electron fuse "EnableEmbeddedAsarIntegrityValidation" is off (`embeddingDisabled()` scans `Antigravity.exe` for the
  fuse sentinel `dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX`; fuse wire version 1, option index 4 must be `0x30`).

**Runtime (seen).** `electron-hook.cjs` waits for `dom-ready`, checks the page origin equals `https://127.0.0.1:<lsPort>`,
calls `contents.insertCSS(css, {cssOrigin:'user'})` once per document, then
`executeJavaScriptInIsolatedWorld(1977, ...)` with `rtlEsApply(settings, fontFaces)`. Settings are read from
`resources\rtl-es-settings.json`, watched with `fs.watchFile` (1 s), so changing a setting needs no restart.

**RTL.** `renderer.js` sets `data-rtl-es-dir="rtl|ltr"` (not the `dir` attribute) on paragraphs, list items, tables, quotes and the
composer, using a `MutationObserver` + `requestAnimationFrame` queue. `chat.css` then applies
`direction`, `text-align: start`, `unicode-bidi: isolate`. Code (`pre, code, kbd, samp, .code-block, .monaco-editor`) is forced
`direction: ltr; text-align: left; unicode-bidi: isolate` and mono font.

**Font.** `FontFace(name, Uint8Array(base64), {weight})` added to `document.fonts`, family name `RTL ES <preset>`; CSS variable
`--rtl-es-font`, applied with `font-family: var(--rtl-es-font) !important` only to markdown roots, the user bubble
`[data-testid="user-message-content"] [data-quotable]` and the composer editor. No network access.

**Width.** `html[data-rtl-es-layout] { --max-conversation-width: var(--rtl-es-width) !important }` and an override for
`[style*="max-width: max(30vw, var(--max-conversation-width"]` (an inline style the app writes).

**Install/restore.** Backup `resources\app.asar.rtl-es-<sha256-of-original>.bak`, write lock `resources\rtl-es.install.lock`,
refuses while `Antigravity.exe` runs (PowerShell `Get-Process` check on the exact path), re-reads the asar before replacing it,
atomic temp-file rename, verifies the written archive. Re-applying on an already patched archive rebuilds from the verified
backup; after an app update the new original archive is simply patched afresh (a new hash-named backup).

**Known limits.** README.fa.md: validated only on 2.33.0 and 2.34.0; an update replaces `app.asar` and removes the patch (panel shows
"ready to apply" again). The history file lists 2.35.2 as installed with revision 3 and the backup verified; no visual check of
2.35.2 is recorded there.

### 3.2 DeepSeek RTL ES V1 (`.bat` that edits `app.asar`)

Files: `deepseek-rtl-es-v1/Apply-Persian-RTL.bat` (v1.1.0), `Restore-Original-UI.bat` (identical except `DSH_RTL_MODE=restore`),
`v1.0.0-from-zip/Apply-Persian-RTL.bat` (older). The `.bat` is a self-extracting wrapper: line 9 starts PowerShell, reads
the file itself, splits at the line `# POWERSHELL_PAYLOAD` and runs the rest as a script block (ExecutionPolicy Bypass).

**Mechanism (seen).** The payload parses the ASAR header in PowerShell, appends two new files and rewrites `index.html`:

```
dsh/node_modules/@deepseek-ai/dsh-web-frontend/dist/index.html       (entry edited: marker + link + script before </head>)
dsh/node_modules/@deepseek-ai/dsh-web-frontend/dist/assets/dsh-rtl-v1.js   (new)
dsh/node_modules/@deepseek-ai/dsh-web-frontend/dist/assets/dsh-rtl-v1.css  (new)
<!-- dsh-rtl-patch-v1 --> <link rel="stylesheet" href="./assets/dsh-rtl-v1.css" /> <script defer src="./assets/dsh-rtl-v1.js"></script>
```

**Anchors that were discovered at install time instead of hard-coded (seen).** The Markdown root class is a CSS-module hash
that changes per build, so the installer reads every `<link href="./assets/*.css">` and regex-matches
`\.(_markdown_[A-Za-z0-9]+_\d+)\{[^{}]*font:var\(--dsw-font-markdown-base\)`. In v1.1.0 the user bubble class is read from
`dsh-client-ui-chat/lib/client.js` (`var MessageItem_module_css_default = {... "bubble": "..."}`), requiring
`function UserContent(` and `conversation.user.text`. Manifest check: `name === '@deepseek-ai/dsh-desktop'`. If a regex fails the
installer stops with "The Markdown renderer differs from this supported build. No changes were made." Today's `inspectDeepSeek()`
uses the same markdown-class trick.

**RTL (seen).** `direction(text)`: any character that is an Arabic-script letter (`\p{Script=Arabic}` and `\p{Letter}`) gives
`rtl`, otherwise `ltr`. `patch(root)` walks `p, li, h1-h6, blockquote, td, th, dt, dd, figcaption` and writes real `dir` attributes
plus `data-dsh-rtl-block`; `ul, ol, table` get `data-dsh-rtl-structure`; `pre, .katex, .mermaid` get `ltr` (`data-dsh-rtl-technical`);
`a, button` get `dir="auto"`, `code, kbd, samp` get `ltr` (`data-dsh-rtl-inline`). Batched with a 50 ms timer. CSS: `unicode-bidi: isolate`,
`text-align: start`, list padding `padding-inline-start: 2em`, and a mirrored blockquote border using
`var(--dsw-alias-label-caption, #888)`.

**Font / width.** Neither (the header comment says fonts and chats are untouched).

**Install/restore (seen).** `resources\dsh-rtl-backups\<yyyyMMdd-HHmmss-xxxxxxxx>\app.asar.original` + `manifest.json`,
state `resources\dsh-rtl-backups\current.json` (`schema, patchVersion, originalSha256, patchedSha256, markdownClass, userBubbleClass`),
lock `.dsh-rtl-operation.lock`. Refuses to run while any `DeepSeek Harness` process runs from that folder ("including its tray icon").
Writes the new archive to a temp file, verifies every edited entry, then `[IO.File]::Replace`, falling back to copy with the verified
backup; re-hashes the result. Restore refuses if the archive hash is neither original nor patched ("possibly after an update").
v1.0.0 to v1.1.0 upgrade rebuilds from the first backup. v1.1.0 added user bubbles and `button` as inline.

**Known limits / why superseded.** Direction only; no font, no width (the 920 px cap was only found later, see history).
The PowerShell ASAR parser duplicates logic that now lives in `asar.mjs`. It does not check the ASAR-integrity fuse (V2.1 does).
Pinned version unknown; the history file says the project's DeepSeek tests were on `0.2.2-rc.3` and `rc.5` (inferred that V1 was
also made against an rc build).

### 3.3 DeepSeek RTL ES V2 and V2.1

Files: `deepseek-rtl-es-v2/Apply-DeepSeek-RTL.bat`, `Restore-DeepSeek-RTL.bat` (calls Apply with `remove`), and `plugin/`
(the plugin form of V2: `client.js`, `index.js`, `cordis.patch.yml`, `package.json`, `locale/*.json`, `icon.svg`).

**Three flavours exist (only two are in the files):**

1. **V2 (original): preload patch (inferred from markers).** The V2.1 installer looks for a marker line
   `// RTL ES V2 original SHA-256: <hash>` at the end of `lib/preload-app.cjs` to detect and upgrade the old patch. The code of that
   version is not in the folders I read, so how it injected is **(unverified)**.
2. **V2.1: HTML injection (seen).** Same idea as V1: appends `assets/dsh-rtl-es-v2-1.js` and `.css`, edits `index.html`, marker
   `<!-- RTL ES V2.1 original SHA-256: <hash> -->`, backup `app.asar.rtl-es-v2.<hash>.bak`, lock `app.asar.rtl-es-v2.lock`.
   Actions via `DSH_RTL_ACTION`: `apply`, `check` (exit code 1 = "not applied", prints compatibility), `remove`.
3. **Plugin form (`plugin/client.js`) (seen).** Same detection logic as a Cordis client plugin with a 4-mode setting (auto, rtl, ltr,
   disabled), stored in `localStorage["es_v2_rtl_mode"]` and migrated from `dsh_auto_rtl_direction`.

**Key ideas worth remembering (seen):**

- *Installer runs on the app's own runtime.* The `.bat` extracts the payload after the line `:: DSH_RTL_SCRIPT` to a temp `.cjs` and runs
  `& "DeepSeek Harness.exe" tmp.cjs` with `ELECTRON_RUN_AS_NODE=1`, using `require('node:original-fs')`. No Node.js install is needed (the
  current panel needs Node 20+). It only works if the app's RunAsNode fuse is enabled **(unverified for the current build; the
  history file says RunAsNode is off in Codex)**.
- *Serialise the in-page function.* The page script is a real function `installDirection(markdownClass)` in the installer; the
  patch embeds it with `'(' + installDirection.toString() + ')(' + JSON.stringify(markdownClass) + ');'` and syntax-checks it with
  `new vm.Script(...)` before writing. This keeps the in-page code lint-able.
- *Fuse check before patching.* `checkCompatibility()` reads the fuse sentinel in the exe and refuses unless embedded ASAR
  integrity validation is off. Also verifies that main still serves assets (`url.pathname.startsWith("/assets/")`) and that
  `"dsh-web-frontend", "dist"` is present. The current `inspectDeepSeek()` keeps the `"dsh-web-frontend", "dist"` check (and the
  fuse check lives in `install.mjs`) but does not check the `/assets/` route, because it no longer injects through HTML.
- *Hook-free, no main-process anchor.* HTML injection only needs `</head>` in `index.html` and the asset route. That is the least
  fragile anchor of all approaches here (see checklist).
- *Direction rules (seen).* V2.1 uses `[data-conversation-content]`, `[data-message-bubble]`, markdown class + block tags,
  `[data-input-scroll] :is([data-lexical-editor], textarea)` and `... > p`; empty composer defaults to `rtl`. Attribute
  `data-dsh-rtl-es-direction`; CSS `direction: rtl !important; text-align: right !important` for chat scope, `padding-inline-start:
  1.5em` for lists, mirrored blockquote border, code `unicode-bidi: isolate`.
- *Font ownership.* `plugin/client.js` header: fonts "are owned by the theme plugin (`@deepseek-ai/dsh-client-ui-theme` →
  `textFontFamily`)". So DeepSeek Harness has a native text-font setting; using it avoids CSS injection for fonts (the
  setting's existence is only (inferred) from this comment).

**Superseded because (inferred).** It still has no font, no width and no live settings; the panel gives all of these and one
installer for every harness. The current code accepts both V2 markers only with a matching hash-named backup and otherwise tells you
to restore with the old installer first (`deepSeekLegacyPatch()` in `deepseek-compat.mjs`).

### 3.4 DeepSeek `font-and-rtl rm1 v1` (first Cordis client plugin)

Files: `deepseek-font-and-rtl-rm1-v1/` (`client.js` 17 KB, `package.json`, `cordis.patch.yml`, `index.js`, locales EN/FA/ZH).

**Plugin contract (seen).**

```json
"dsh": { "bundle": { "patch": "./cordis.patch.yml" },
         "client": { "platform": "web", "immediately": true, "inject": ["@deepseek-ai/dsh-client-ui-settings-general"] } }
```
```yaml
- insert:
    - id: font-and-rtl
      name: '@local/font-and-rtl'
```
```js
window.__ModuleLoader__.load({ id: '@local/font-and-rtl', factory(require) { const React = require('react'); ...
  return { inject: ['slots'], apply(ctx) { ctx.slots.inject('settings.general.item', () =>
    ctx.slots.register({ name: 'settings.general.item', id: 'font-and-rtl-settings', order: 11.2 }, FontAndRtlSettingsRow)); } }; } });
```

`index.js` is an empty host half (`apply(ctx) {}`); everything lives in the browser half. The settings row is built with
`React.createElement` and the app's CSS variables (`--dsw-alias-label-primary`, `--dsw-radius-md`, ...). How the plugin folder was
installed into the app is **(unverified)**; the third-party README documents `Plugins > Install` and `dsh plugin ... add`.

**Font (seen).** Preset map `FONT_MAP` (Vazirmatn, Shabnam, Sahel, Samim, Dana, Yekan Bakh, IRANYekan, B Yekan, Tahoma, Segoe UI, Inter, custom).
Only Vazirmatn is fetched: `<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;600;700&display=swap">`;
the others need the font installed. Sets the app's own variables on `:root`:
`--dsh-font-family-text-custom`, `--dsh-font-family-text`, `--dsw-font-family`, then `!important` `font-family` on `body`, inputs,
`[data-composer-input]`, `[contenteditable]`, `[class*="_bubble"]`, `[class*="_body"]`, `[class*="_root"]`; code keeps `--ds-font-family-code`.

**RTL (seen).** First `[\p{L}\p{N}]` character decides (Arabic ranges `\u0600-\u06FF` ...), sets `dir` and `data-is-rtl`; composer
paragraphs individually; `input/keyup/paste/compositionend` listeners for live typing. CSS also uses `unicode-bidi: plaintext` and
`[dir="auto"]:dir(rtl)`. Selectors include the hashed class `.AkCqbG_bubble` and attribute-substring guards `[class*="_bubble"]`.

**Limits.** Requires network for the font; broad `[class*="_body"] ... !important` rules risk catching UI chrome; hashed class
names; no width. No restore besides uninstalling the plugin.

### 3.5 Third-party "AI RTL" plugin (studied, not reused)

Archive: our own notes only (`deepseek-ai-rtl-plugin/NOTES.md`). The vendor's files are not kept in this project because the licence is All Rights Reserved (no copying or distribution).
Facts from the README and from grepping the bundle: header button via slot `conversation.session.header.utilities`; engine on/off and
3 algorithms (`advanced_full` default, `advanced_section`, `first_word`) remembered in localStorage; `MutationObserver` +
`IntersectionObserver`; `data-ai-rtl-*` ownership attributes on `<html>` shared with the author's browser extension; code,
`[data-code-wrap]` and KaTeX stay LTR; fonts via a class `AiRtlHarnessFont` and `body.ai-rtl-on`. The bundle also fetches notices
from `https://api.ai-rtl.ir` and shows donation links; **do not install it in the harness without deciding that is acceptable
(I did not run it)**. Idea worth borrowing (not code): count RTL vs LTR words so that "React یک کتابخانه است" stays RTL; the current
`detect()` already does a similar letter-count.

### 3.6 Cursor hand-edited core CSS

Details in `archive/legacy/cursor/NOTE.md` and `composer-width-rules.css`. Summary: a 935 KB minified stock-like
`workbench.desktop.main.css` (dated 2025-04-25). I diffed rule-by-rule against the stylesheet of the installed Cursor 3.21.16:
there are no Persian fonts and no RTL logic. The only likely hand edit (inferred) is `--composer-max-width:unset` (stock
`840px`), which lifts the `max-width` that `.composer-bar` uses. Reuse: set that variable (or the new equivalent) and repeat after
each update. Cautions read from the install: `product.json` has a `checksums` entry for `vs/workbench/workbench.desktop.main.css`
(effect of a mismatch not tested), and the install ships a second sheet `workbench.glass.main.css` that has the same variable.

### 3.7 Stylus userstyles (and the `antigravity-rtl.css` probe)

- `antigravity-rtl.css` is 182 bytes: a Persian comment says "test code: if the file is read correctly, all menu and tab text must
  turn red" and one rule `* { color: #ff0000 !important; }`. It is only a probe that a CSS file is picked up (inferred: for the
  Antigravity IDE / an extension that loads a user stylesheet; nothing in the file says which). Outcome unknown.
- Web chat userstyles from the (private) `stylus-*.json` backups, read for technique only and **not copied**:
  `DeepSeek-RTL` (2025-02-07): `@-moz-document domain("chat.deepseek.com")`, Vazirmatn `@font-face` from raw.githubusercontent,
  `direction: rtl; text-align: right; unicode-bidi: embed` on the hashed classes `.dad65929, .fa81, .fbb737a4` and on `.ds-markdown`;
  `DeepSeek Chat Responsive` (2025-02-21): `width/max-width: 100% !important` and `overflow-x: hidden` on hashed classes
  (`.b83ee326`, `.f6004764`, `.f9bf7997` ...) plus `.ds-markdown`, and absolute positioning of the copy/edit icons;
  `claude.ai2` (2025-02, re-saved 2026-05): `.font-claude-message p`, `.font-styrene p`, `.whitespace-pre-wrap`,
  `.headers-v2.markdown.prose` forced RTL + Vazir.
  Lesson (inferred): static `direction: rtl` on everything makes English paragraphs right-aligned; only the stable class
  `.ds-markdown` and `.ds-icon-button` survived across builds, the hash classes did not.
- `stylus/notebooklm-rtl-vazir-v3.7.2.user.css` (archived as a CSS-only sample): per-region `direction: rtl; text-align: right`,
  `line-height: 1.8em`, `transform: scaleX(-1)` to mirror a scroll icon, and a font fix for SVG text (`text.node-name`).

### 3.8 Tampermonkey userscripts

Archived (decoded from the base64 `source` fields of the export): `tampermonkey/gemini-rtl.user.js` (disabled in the export),
`claude-ai-rtl.user.js`, `qwen-chat-rtl.user.js`, `deepseek-web-rtl.user.js`. The YouTube script was left out.

| Script | RTL detection | Fonts | DOM hooks (seen) |
|---|---|---|---|
| Gemini v2.1.0 (CSS only) | none; forces RTL on custom elements | `@font-face` raw.githubusercontent | `user-query`, `model-response`, `message-content`, `.ql-editor`, `rich-textarea`, `.code-block-decoration`, `.formatted-code-block-internal-container`, `.katex` |
| Claude.ai v2.1.0 | any Arabic char in the first 80 chars; class `fa-smart-rtl`; composer gets `dir` on input | jsDelivr Vazirmatn v33.003, weights 400/500/700 | `.standard-markdown p/li/h1-3`, `[data-testid="user-message"] p`, `.tiptap.ProseMirror`, `[data-composer-placeholder]`, `.dframe-sidebar [data-row-label]`, `[data-testid="chat-title-split"]` |
| Qwen Chat v1.0.0 | any Persian char in the element; `dir` + `data-is-fa` | `@import` Vazirmatn-font-face.css (jsDelivr) | `.qwen-markdown-paragraph/-heading/-list-item/-blockquote/-codespan/-latex`, `.user-message-content`, `.chat-item-title-text`, `.message-input-textarea` |
| DeepSeek web v1.1.0 | Arabic char in the first 120 chars; `data-fa-dir`, `data-fa-done` guard | `@import` jsDelivr | `.ds-markdown`, `.ds-markdown-paragraph`, `.ds-assistant-message-main-content`, `.ds-collapsible-text`, `textarea._27c9245`, `.md-code-block`, `.md-code-block-banner-wrap`, task-list items |

Shared craft (seen): a `Set` of pending nodes flushed once per `requestAnimationFrame`; a `data-*-done` guard so each node is
checked once (cheap while tokens stream, but see caveat below); an `isConnected` check; code and KaTeX in a
"protected zone" with `direction: ltr; unicode-bidi: isolate`.

---

## 4. Techniques that were used in more than one place

### 4.1 Direction detection, oldest to newest

| Era | Rule |
|---|---|
| Stylus / Gemini userscript | None: static `direction: rtl` for all chat text. |
| rm1 v1 plugin; V2 plugin; Claude TM | First strong letter (or first N chars) decides; sets `dir` or a class. |
| V1 `.bat`; V2.1; Qwen/DeepSeek TM | Any Arabic-script letter in the element gives `rtl` (DeepSeek TM looks at the first 120 characters only). |
| AI RTL plugin | Count RTL vs LTR words; per-section option. |
| Current `renderer.js` | First strong letter wins if RTL; if it is LTR, still RTL when there are at least 4 RTL letters and RTL >= 0.7 x LTR; URLs and Windows paths ignored; a list/quote/table gets one direction for the whole group; `data-rtl-es-dir` instead of `dir`. |

Note (inferred): "done once" guards (TM scripts) are wrong for streaming messages whose first token is Latin; the current code
re-queues on `characterData` and attribute changes instead.

### 4.2 Keeping code LTR

Every approach used the same list: `pre, code, kbd, samp` + app-specific wrappers (`.code-block`, `.monaco-editor`,
`[data-code-block-content]`, `[data-code-block-banner]`, `[data-code-wrap]`, `.md-code-block`, `.katex`, `.mermaid`) with
`direction: ltr; text-align: left; unicode-bidi: isolate`. The detection loops skip those nodes (`closest(skip)`).

### 4.3 Selector cheat-sheet by app (all (seen) in the files above; web DOM may differ from the desktop app's DOM)

| App | Older hooks | Current hooks |
|---|---|---|
| Antigravity Hub | (V1 = current) | `[data-testid="conversation-view" / "subagent-tab-conversation" / "side-question-tab-conversation"]`, `[data-markdown-root]`, `[data-markdown-virtualized]`, `[data-testid="user-message-content"] [data-quotable]`, `[data-testid="agent-input-box"]`, `[data-agent-composer-root]`; width var `--max-conversation-width` |
| DeepSeek Harness | `.AkCqbG_bubble`, `[class*="_bubble"]`, `[class*="_body"] p`, `.md-p`, `[data-composer-input]` (rm1); discovered `._markdown_<hash>_<n>` and `bubble` class (V1); `[data-input-scroll]` (V2.1) | `[data-conversation-content]`, `[data-message-bubble]`, `[data-input-scroll] [data-lexical-editor]`, discovered markdown class; width vars `--dsh-chat-content-width`, `--dsh-conversation-column-width`, `--dsh-composer-side-clearance`, `--dsh-composer-card-max-width`, `[data-width-handle]` |
| Claude (claude.ai) | `.font-claude-message`, `.font-styrene`, `.headers-v2.markdown.prose` (Stylus); `.standard-markdown`, `.tiptap.ProseMirror`, `.dframe-sidebar [data-row-label]` (TM) | `[data-testid="chat-column"]`, `.epitaxy-chat-panel`, `[data-epitaxy-transcript-region]`, `.standard-markdown`, `.progressive-markdown`, `[data-testid="assistant-message"]`, `.epitaxy-markdown`, `[data-testid="code-prompt-input"]`, `[data-cds="ChatComposerEditor"]`; width vars `--transcript-width`, `--transcript-measure` |
| Qwen | `.qwen-markdown-*`, `.message-input-textarea` (web TM) | QwenWork desktop: `[data-slot="markdown"]`, `[data-assistant-message-id]`, `[data-conversation-user-text]`, `[data-voice-input-target="chat-input"]` (different DOM from the web) |
| Cursor | `.composer-bar`, `--composer-max-width` | (not patched by the project) |

---

## 5. When a new harness version breaks the current patch: how to reuse these ideas

First work out *which layer* broke. Use the existing tooling (`node app\server\server.mjs status --harness <id>`, then `check`; the
`reason` codes come from the compat files):

| Symptom | Layer | First thing to look at |
|---|---|---|
| Panel says unsupported with `hub-origin`, `hub-window`, `hub-contents`, `deepseek-view`, `deepseek-layout`, `qwenwork-view/layout`, `autoclaw-view/layout` | **Anchor** (where the hook attaches, or which markers prove the layout) | the matching `*-compat.mjs`; open the new bundle and find the moved symbol |
| `archive-protected` | **App integrity** (ASAR integrity fuse is on) | section 5.D |
| Patch installed, app starts, but fonts/direction/width are wrong | **Selectors / CSS variables** | section 5.B |
| Mixed text is on the wrong side or flips while streaming | **Direction logic** | section 5.E |
| App fails to start after patch | **Archive or hook error** | restore from the hash-named backup first |

### A. Quick safety rules (learned in the legacy installers)

- Keep a backup named by the SHA-256 of the original; refuse restore if the current file is neither original nor patched.
- Close the app **and its tray icon** (V1/V2 messages); use a lock file; re-hash right before replacing.
- Never blind-copy an old patch onto a new build: every legacy installer first proves the layout and stops with "no changes were
  made" otherwise.
- Test on a copy of the install folder in the system temp folder (`mkdtemp`), delete in `finally` (the project history records a
  leftover 1 GB test copy).

### B. Only the CSS/DOM hooks changed (the app still starts and the patch installs)

1. Open DevTools in the app if it allows it (Claude uses Developer Mode + a Snippet; others may not). Test candidate CSS by hand.
2. Re-find the chat roots with **stable attributes** (`data-testid`, `data-*` markers, semantic class names such as `.ds-markdown`,
   `.standard-markdown`) in preference to hashed classes. Every legacy hashed class broke (`.dad65929`, `.AkCqbG_bubble`);
   the installers that **discover** the hashed name from the shipped CSS (`_markdown_<hash>_<n>`) survived.
3. Compare with the cheat-sheet in 4.3: old selectors that still exist are a cheap fallback; add them to the harness `targets`.
4. For width, look for the app's own width variable or an inline `max-width` (Antigravity `--max-conversation-width`, DeepSeek
   `--dsh-chat-content-width`, Claude `--transcript-width`, Cursor `--composer-max-width`). Override the variable instead of the
   many rules that read it.
5. Font: if the app has its own font setting (DeepSeek `textFontFamily`, Codex Appearance), try it before injecting CSS.

### C. The anchor moved (main-process hook cannot be placed)

Try in this order, from least to most invasive. (Items 2-6 are not currently implemented for the harness that broke; each is a
prototype idea, not a tested recipe.)

1. **Re-anchor the hook.** Both newer harness profiles (QwenWork, AutoClaw) use the generic
   `app.on('web-contents-created', (_e, contents) => { if (contents.getType()==='window') attach(...) })`, which needs no
   app-specific window factory. Antigravity and DeepSeek use specific anchors (`getHubWebContents`, `window.loadURL`); a
   generic `web-contents-created` hook might replace them **(inferred, untested)**.
2. **HTML injection (V1 / V2.1).** Add `<link>` and `<script defer>` to the frontend `index.html` inside the asar. Needs only
   `</head>` and an asset route. Loses the main-process niceties (live settings via file watch, isolated world); the page script would
   have to read settings itself (e.g. from `localStorage` as the plugins did, or be rebuilt per setting).
3. **Preload injection (V2 original).** Append to the app's `preload-app.cjs` (DeepSeek). Runs before page scripts; code of the
   old version is not available, only its marker.
4. **App plugin system (rm1 v1 / V2 plugin).** For DeepSeek Harness: ship `package.json` (`dsh.client`) + `cordis.patch.yml` +
   `client.js` and add it from the app's Plugins UI. Survives an `app.asar` replacement only if the plugin folder lives outside the
   asar **(unverified)**. Also gives a native settings row, and (inferred) needs no change to `app.asar`, hence no integrity-fuse issue.
5. **Extension or user stylesheet.** For VS Code-style apps (Cursor, Kiro, Antigravity IDE), a "custom CSS" extension or a
   user stylesheet might be enough; the 2026-06 probe `antigravity-rtl.css` was an attempt at exactly that. Result unknown.
6. **Edit the app's core CSS (Cursor-style).** Works for variables such as `--composer-max-width`, no asar needed on VS Code forks,
   but it is overwritten by updates and may trip `product.json` checksums.
7. **DevTools snippet** (the current Claude path) as a last resort that needs no file changes, with the cost that the snippet must
   be re-run after every reload.
8. Not tried before: launching with `--remote-debugging-port` and injecting CSS over CDP (the history file suggests it for Codex;
   untested, and may be blocked by fuses).

### D. `archive-protected` (ASAR integrity fuse on)

No legacy approach bypassed it; V2.1 and the current installer simply **refuse**. Options that already worked for other
harnesses: an unpacked app folder (AutoClaw), native appearance settings (Codex), a snippet in DevTools (Claude), the plugin
route (DeepSeek, if the fuse blocks the asar edit). Legacy ideas that might apply: CSS-only extension (3.7), core-CSS edit if the
app is a VS Code fork (3.6).

### E. Direction logic regressed

- Fallback 1 (simple): "any Arabic-script letter in the element gives RTL" (V1/V2.1/Qwen/DeepSeek TM). Easy to reason about, but
  English paragraphs that quote one Persian word turn RTL.
- Fallback 2 (CSS only): `unicode-bidi: plaintext; text-align: start` (rm1 v1) or `dir="auto"` with `:dir(rtl)` (V2 plugin).
  No JavaScript, so it survives a broken renderer, but lists and tables then follow their first item only.
- Keep the guard rails the current code already has: isolate code, ignore URLs/paths for prose, group lists, re-run on streaming.

### F. Checklist for the next break

1. Record the failing version, the `status`/`check` output and the reason code.
2. Diff the anchor files of old and new bundle (the compat file lists exactly which strings it relies on).
3. Try 5.B first; most breaks historically were selectors, not anchors.
4. If an anchor is gone, pick the next item in 5.C that is possible without turning the integrity fuse off.
5. Verify with the three samples from the history file (Persian, English, mixed with link/number/list/table cell/code) at narrow and wide
   widths; check composer, user bubble, assistant reply, title and sidebar separately.
6. Add the result (version, date, what worked) to `docs\PROJECT-CHAT-HISTORY.md`.

---

## 6. Caveats: what I could not verify

- **Nothing was executed.** I did not run any `.bat`, plugin, userscript or app, and did not open DeepSeek Harness, Antigravity or
  Cursor. All behaviour descriptions are from reading code.
- **App versions.** The DeepSeek scripts do not pin a version (they check `name === '@deepseek-ai/dsh-desktop'`). The Cursor file does not
  record its version. Only the Antigravity panel has stated versions (2.33.0 / 2.34.0; revision 2 in V1, 3 now).
- **Original V2 (preload) patch** is not in the files; I know only the marker it left in `lib/preload-app.cjs`.
- **How `@local/...` plugins were installed** into DeepSeek Harness, and whether they survive updates, is not documented in the files.
- **`ELECTRON_RUN_AS_NODE` in V2.1** presumes the app's RunAsNode fuse is on; not checked against the installed build.
- **Cursor hand edit** (`--composer-max-width: unset`) is an inference from comparing with Cursor 3.21.16 (stock `840px`); the old file's
  Cursor version is unknown, so an older stock build might have used another value. I found no other edit, but a minified diff
  across versions cannot prove there are none.
- **`antigravity-rtl.css`** purpose and target (IDE vs Desktop) are inferred from its comment.
- **Third-party plugin:** I only grepped the minified bundle; the network behaviour (notices from `api.ai-rtl.ir`) is read from code, not observed.
- **Stylus/ZeroOmega.** I read (not copied) only the DeepSeek and claude.ai userstyles inside the latest Stylus JSON backup to understand
  the technique; no other Stylus entry, no personal prompt/URL file and nothing from `ZeroOmega\` was read or copied.
- **Dates** are file mtimes/creation times in the legacy folder, which can differ from when the work was done.
- The statements about the *current* project come from the files as they were while another agent was moving them (`app\...` layout);
  names may change.
