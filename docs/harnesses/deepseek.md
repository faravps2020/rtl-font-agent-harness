# DeepSeek Harness (desktop chat)

Delivery kind `patch`: hook and assets are appended to `resources\app.asar`, the entry `lib/main.js` is edited. Overview:
[README.md](README.md). Rules: [../CONTRIBUTING-AGENTS.md](../CONTRIBUTING-AGENTS.md).

## Identity

| Field | Value |
|---|---|
| Product / registry id | DeepSeek Harness desktop ("DeepSeek Desktop Chat" profile) / `deepseek` |
| Delivery kind | `patch` (asar append + one edited file) |
| Executable | `DeepSeek Harness.exe` |
| Package name, entry | `@deepseek-ai/dsh-desktop`, `main: lib/main.js` (an ES module); accepted versions `/^\d+\.\d+\.\d+/` (matches `0.2.2-rc.5`) |
| Hook target / archive folder | `lib/main.js` / `lib/rtl-es/` |
| Install location (seen) | `%LOCALAPPDATA%\Programs\DeepSeek Harness` (per-user installer: `Uninstall DeepSeek Harness.exe`, `app-update.yml`) |
| Discovery | same chain as the other harnesses: `RTL_ES_DEEPSEEK_DIR`, remembered path, running process, registry, shortcuts, `%LOCALAPPDATA%\Programs\DeepSeek Harness`, `Program Files` |
| Fuses / ASAR integrity | `DeepSeek Harness.exe`: EnableEmbeddedAsarIntegrityValidation = 0, OnlyLoadAppFromAsar = 0, RunAsNode = 1 (seen) |
| Admin rights | not needed |
| `patchRevision` / `testedVersion` | **5** / `0.3.0-rc.2` ([install.mjs](../../app/server/install.mjs)) |
| Installed 2026-11-27 (seen) | **0.2.2-rc.5**, patch **r4** (`appVersion 0.2.2-rc.5`, `revision 4`), backup `resources\app.asar.rtl-es-5ec8acd9...0f69.bak` (verified) |
| Sizes (seen) | original `app.asar` 244 547 552 B in 0.3.0-rc.2. DeepSeek uses a 512 MiB input limit. |
| Settings file read at run time | `resources\rtl-es-settings.json` |

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 0.3.0-rc.2 | r5 | ASAR patch with chat anchor discovery in CSS and JS | Codex (GPT-6) | 2026-12-14 | Found the new `GRA1Wq_markdown` rule in the client primitives bundle. |
| 0.2.2-rc.5 | r4 | asar patch + electron-hook | Codex (OpenAI Codex/ChatGPT agent, inferred from chat-history links) | 2026-11-22 | Active on owner's machine; `testedVersion`. r4 = fix of the 920 px chat-width cap. Applied 16:11 (file time of the patched asar), the CSS was last edited 16:00 and the snapshot zip is 16:02 (seen). Re-checked read-only 2026-11-27 by Claude: `installed`, backup verified, `check` passes. Installed hook files are older than the current sources but behave the same (see Known limits). Not visually re-verified since |

Not in the table because the revision is not recorded anywhere: (a) the first patch of rc.5 on the owner's machine (backup created
2026-11-21 02:56, so r1 to r3); (b) the installs and restores on a test copy of `0.2.2-rc.3` mentioned by the history; (c) the legacy
RTL ES V1/V2/V2.1 patches (the code treats them as revision 0, `legacy: true`; app version not pinned in those tools).

## How it works today

**Hook placement.** [deepseek-compat.mjs](../../app/harnesses/deepseek/deepseek-compat.mjs) prepends
`import rtlEsAttach from "./rtl-es/electron-hook.cjs";` to `lib/main.js` and attaches before the main window's promise-based navigation.
The inspector captures the local variable bound to `mainWindow`. It also accepts the previously verified `next.promise = window.loadURL(url).catch(` form for older builds. The hook's `attached` WeakSet prevents duplicate attachment.

**Runtime** ([electron-hook.cjs](../../app/inject/electron-hook.cjs)). On `dom-ready` it accepts only the page whose protocol and host
equal `dsh-app://app` (no credentials), inserts the stylesheet with the placeholder `__DSH_MARKDOWN__` replaced by the discovered class,
and runs `rtlEsApply(settings, faces, markdownClass)` in isolated world 1977. The class name must be a single safe CSS class token.
Settings: `process.resourcesPath\rtl-es-settings.json`, polled every second.

**Direction** ([renderer.js](../../app/inject/renderer.js), DeepSeek branch). Targets: `[data-conversation-content] .<markdownClass>` and its
`p, h1-h6, ul, ol, li, blockquote, table, th, td`; `[data-conversation-content] [data-message-bubble]` (sent bubbles);
`[data-input-scroll] :is([data-lexical-editor], textarea)` and its `p`. Tagging, group rules and `ignore` list as in
[README.md](README.md#what-all-patchable-harnesses-share); additionally `[data-code-wrap]`, `[data-code-block-content]`,
`[data-code-block-banner]`, `.mermaid`, `math`, `.katex` are never tagged. CSS ([deepseek-chat.css](../../app/harnesses/deepseek/deepseek-chat.css)):
`direction`, `text-align: start`, `unicode-bidi: isolate`, list `padding-inline-start: 1.65em`, an RTL blockquote border moved to the inline
start (`var(--dsw-alias-label-caption, #888)`), code forced LTR with `var(--dsw-font-family-mono, ui-monospace, Consolas, monospace)`.

**Font.** `--rtl-es-font` on `<html>`, `FontFace("RTL ES <preset>")`; `font-family: var(--rtl-es-font) !important` on the markdown class, bubbles and the
editor (only when `data-rtl-es-font` is set); size and leading from `--rtl-es-size`/`--rtl-es-leading`.

**Responsive width.** The app's own axis is `--dsh-chat-content-width`, defined in `ConversationRoot.module.css` as
`var(--dsh-chat-user-width, clamp(680px, calc(var(--dsh-conversation-column-width, 0px) * 0.64), 920px))` (seen in the installed rc.5
sources); the composer card uses `--dsh-composer-card-max-width: calc(var(--dsh-chat-content-width) + 32px)`. The patch computes
`--rtl-es-deepseek-available = max(0px, column width - 2 * (--dsh-composer-side-clearance + 16px) - --dsh-scrollbar-width)` from
`--dsh-conversation-column-width`, then: `fit` sets `--dsh-chat-content-width` to that value; `wide` sets
`min(var(--rtl-es-width), available)` (so a narrow window still shrinks it); the composer card width is recomputed from the content width
plus two side clearances; the draggable `[data-conversation-content] > [data-width-handle]` is hidden. Images, video and `pre` are
capped at `max-inline-size: 100%`.

**Anchors the inspector requires** (`inspectDeepSeek`):

| Reason code | Required text | File |
|---|---|---|
| `deepseek-view` | `/\bconst\s+SCHEME\s*=\s*(['"])dsh-app\1/`, the strings `://app/`, `"dsh-web-frontend", "dist"`, `"./preload-app.cjs"` | `lib/main.js` |
| `deepseek-view` | A verified main navigation hook and the renderer's `#root` | `lib/main.js` and the renderer entry HTML |
| `deepseek-layout` | Conversation, sent message and editor attributes, plus the content, column and composer width variables | Frontend assets and `dsh-client-ui-*` package bundles |
| `deepseek-markdown` | Exactly one markdown class using `font: var(--dsw-font-markdown-base)`. Modern classes are corroborated by their CSS-module `markdown` mapping. | Standalone CSS and styles embedded in the verified UI bundles |

Legacy markers (`deepSeekLegacyPatch`): `<!-- RTL ES V2.1 original SHA-256: <64 hex> -->` in that `index.html`,
`// RTL ES V2 original SHA-256: <64 hex>` in `lib/preload-app.cjs`, or `dsh-rtl-patch-v1`. One valid marker is upgraded from the matching
`app.asar.rtl-es-v2.<hash>.bak`; contradicting or V1 markers stop with "The existing DeepSeek RTL patch must be restored with its original
installer."

## Legacy and history

DeepSeek Harness has the richest prehistory; details in [LEGACY-APPROACHES](../LEGACY-APPROACHES.md), files in
[archive/legacy/](../../archive/legacy/README.md).

| Date (file times) | Approach | Result | Where |
|---|---|---|---|
| 2025-02 | Stylus userstyles for `chat.deepseek.com` (static RTL on hashed classes, `width: 100%`) | web only; hashed classes died | [3.7](../LEGACY-APPROACHES.md#37-stylus-userstyles-and-the-antigravity-rtlcss-probe) |
| 2026-09-18 | Tampermonkey `deepseek-web-rtl` (`.ds-markdown`, first 120 chars) | web only; selector notes useful | [3.8](../LEGACY-APPROACHES.md#38-tampermonkey-userscripts) |
| 2026-10-12 build | third-party "AI RTL" plugin, studied only (licence, phones home) | not used | [3.5](../LEGACY-APPROACHES.md#35-third-party-ai-rtl-plugin-studied-not-reused) |
| 2026-10-22 | RTL ES V1 `.bat` (PowerShell edits asar, HTML injection `dsh-rtl-v1.js/.css`); direction only | superseded | [3.2](../LEGACY-APPROACHES.md#32-deepseek-rtl-es-v1-bat-that-edits-appasar) |
| 2026-11-03 | `font-and-rtl rm1 v1` Cordis client plugin (settings row, 12 font presets, only Vazirmatn fetched from Google Fonts) | no width; hashed classes | [3.4](../LEGACY-APPROACHES.md#34-deepseek-font-and-rtl-rm1-v1-first-cordis-client-plugin) |
| 2026-11-10 | RTL ES V2 (preload patch) and V2.1 (HTML injection run under the app's own exe with `ELECTRON_RUN_AS_NODE`) | direction only; replaced by the panel | [3.3](../LEGACY-APPROACHES.md#33-deepseek-rtl-es-v2-and-v21) |
| 2026-11-20 to 22 | unified panel with a main-process hook, live settings, fonts, width | current | this page |

**rc.3 to rc.5.** The history says install and restore were tried on a test copy of `0.2.2-rc.3` and that `0.2.2-rc.5` got the width fix and r4.
What differs between the two builds is not recorded; the only build-specific value the code needs is the CSS-module class
(`_markdown_<hash>_<n>`), which is **discovered from the shipped CSS at install time** (rc.5: `_markdown_13jw0_5`, seen) - the technique V1 introduced,
because hashed classes were what killed the Stylus and Tampermonkey approaches.

**The 920 px cap.** Users reported that "fill the window" stopped at about 920 px. Cause (seen in the rc.5 sources): the app clamps its own
`--dsh-chat-content-width` to 680-920 px (64% of the column) and publishes a drag handle. r4 starts from the real column width and the real
composer clearances instead of overriding individual widths, and hides the handle; in `wide` mode the chosen number is a ceiling, not a fixed width.

**Ideas worth retrying if a new build breaks things.**
- Native text font: `plugin/client.js` says the app's theme plugin owns `textFontFamily` (inferred); try it before CSS if font injection stops working.
- RunAsNode is `1` on this build (seen), so the V2.1 trick of running an installer under the app's own exe would work (inferred; not tried).
- HTML injection (V1/V2.1) needs only `</head>` in `dsh-web-frontend/dist/index.html` plus the asset route, the least fragile anchor ([LEGACY 3.3](../LEGACY-APPROACHES.md#33-deepseek-rtl-es-v2-and-v21)).
- The Cordis client plugin route avoids the asar entirely (survival across updates unverified).

## If a new version breaks it

With **Reapply automatically after updates** enabled, the running panel checks new builds and applies the saved settings once the app exits and the structural checks pass. The panel leaves ambiguous builds for review.

1. `status --harness deepseek`, then `check --harness deepseek`.
2. Reason `deepseek-view`: `lib/main.js` changed. Re-find the scheme constant (`const SCHEME = 'dsh-app'`), the `"dsh-web-frontend", "dist"` path,
   `"./preload-app.cjs"` and the single `next.promise = window.loadURL(url).catch(` line (the indentation is captured by the regex). If
   the scheme or host changed, update `trustedUrl()` in the hook and the `"dsh-app://app"` string in `addDeepSeekHook`.
3. Reason `deepseek-layout`: inspect the renderer bundles for renamed conversation, editor or width anchors. For `deepseek-markdown`, inspect the compiled CSS and JS for `font: var(--dsw-font-markdown-base)` and its CSS-module `markdown` mapping.
4. Installs fine but nothing changes: check the `data-*` hooks in the running app; check that `--dsh-conversation-column-width` still exists
   (grep `ConversationRoot.module.css` as above); the legacy cheat-sheet is [LEGACY 4.3](../LEGACY-APPROACHES.md#4-techniques-that-were-used-in-more-than-one-place).
5. `archive-protected`: the fuse is on; legacy options in [LEGACY 5.D](../LEGACY-APPROACHES.md#d-archive-protected-asar-integrity-fuse-on) (plugin route).
6. Validate with `check`, then on a temp copy; bump `patchRevision` if the output changes, update `testedVersion`, add a row here and an entry in
   [../AGENT-LOG.md](../AGENT-LOG.md), update the DeepSeek lines in [PROJECT-CHAT-HISTORY.md](../PROJECT-CHAT-HISTORY.md) and [README.fa.md](../README.fa.md).

## Known limits and open items

- **Not visually re-verified** on rc.5 since r4; the 2026-11-27 checks were `status` and `check`. rc.3 was never re-checked.
- **The installed app UI has not been visually verified with r5.**
- **Installed r4 differs byte-wise from the current r4 sources**: installed `renderer.js` 8 391 B, `electron-hook.cjs` 3 677 B, `config.cjs` 1 370 B;
  current 8 445 / 4 423 / 1 471 B (seen, SHA-256). A line diff shows only the added `profile` parameter (QwenWork, AutoClaw, Claude) and the Codex font-size
  range; `chat.css` and the font catalog are identical. So DeepSeek behaviour is unchanged, but the panel will not offer "update" (same revision).
- A vendor update can replace the archive. Reapply discovers the current class in CSS and JS again.
- Width: if `--dsh-conversation-column-width` stops being published, the formula falls back to `100%` minus the clearances (inferred from the `var(..., 100%)` default); check narrow windows.
- RTL ES V1/V2/V2.1 installs from the owner's old tools cannot be mixed with this patch; restore them with their original installers first.
- Untested: a Cordis plugin delivery, and whether DeepSeek's native `textFontFamily` setting could replace CSS font injection.
