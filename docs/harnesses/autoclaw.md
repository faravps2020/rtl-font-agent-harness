# AutoClaw (zwork)

Delivery kind `patch`, the **unpacked** variant: AutoClaw ships its app as a plain folder, so the patch edits one `.cjs` file and adds a folder; no
ASAR is rewritten. Overview: [README.md](README.md). Rules: [../CONTRIBUTING-AGENTS.md](../CONTRIBUTING-AGENTS.md).

## Identity

| Field | Value |
|---|---|
| Product / registry id | AutoClaw 2 desktop by Zhipu AI, internal package `zwork` ("AutoClaw Desktop Tasks" profile) / `autoclaw` |
| Delivery kind | `patch`, `unpacked: true` (plain file edit plus an added folder) |
| Executable | `AutoClaw2.exe` |
| Package name, entry | `zwork` (read from `resources\app\package.json`), `main: dist/zwork-main-bootstrap.cjs`. A numeric version with an optional prerelease or build suffix is accepted after the structural checks. |
| Patched file / added folder | `resources\app\dist\zwork-main-bootstrap.cjs` / `resources\app\dist\rtl-es-autoclaw-r3\` |
| Install location (seen) | `%LOCALAPPDATA%\Programs\AutoClaw2` (per-user installer, `Uninstall AutoClaw2.exe`); there is no `app.asar`, only `default_app.asar` and the folder `resources\app` |
| Discovery | `RTL_ES_AUTOCLAW_DIR`, remembered path, running process, registry, shortcuts, `%LOCALAPPDATA%\Programs\AutoClaw2`, `Program Files` |
| Fuses / ASAR integrity | `AutoClaw2.exe`: EnableEmbeddedAsarIntegrityValidation = 0, OnlyLoadAppFromAsar = 0, RunAsNode = 1 (seen). For `unpacked` harnesses `install()` does not consult the fuse at all |
| Admin rights | not needed |
| `patchRevision` / `testedVersion` | **3** / `2.6.1` ([install.mjs](../../app/server/install.mjs)) |
| Installed 2026-11-27 (seen) | **2.5.3**, patch **r2**, marker at the end of the bootstrap: `/* RTL ES {"appVersion":"2.5.3","originalHash":"9bf19686...","revision":2,"harness":"autoclaw"} */`; backup `zwork-main-bootstrap.cjs.rtl-es-9bf19686...88e.bak` beside it, verified |
| Status on 2026-11-30 | **2.6.1** detected as `ready`. Original bootstrap 458 371 bytes, r3 output 459 446 bytes. Apply and restore verified on a temporary copy. |
| Settings file read at run time | `resources\rtl-es-settings.json` (profile flag `settingsInResources: true`) |

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 2.6.1 | r3 | unpacked bootstrap patch with identifier-independent checks | Codex (GPT-6) | 2026-11-30 | Actual install reads as `ready` and passes `check`. Installed, reapplied, and restored byte-for-byte on a temporary copy. Reapply preserved saved RTL, Vazirmatn, and fit width after a simulated later release. Appearance inside the running app still needs visual confirmation. |
| 2.5.3 | r2 | unpacked bootstrap patch + electron-hook | Codex (OpenAI Codex/ChatGPT agent, inferred from chat-history links) | 2026-11-23 | Superseded by r3. Fixes wrapped lines in a sent bubble: direction is detected on inline `.zwork-user-text` and its block parent `.markdown-body` aligns the text. Hook folder dated 23:33, snapshot zip 23:28 (seen). Re-checked read-only 2026-11-27 by Claude: `installed`, backup verified, `check` passes. No visual confirmation after r2 is recorded. |
| 2.5.3 | r1 | unpacked bootstrap patch + electron-hook | Codex (OpenAI Codex/ChatGPT agent, inferred from chat-history links) | 2026-11-23 | Superseded by r2. Evidence: the stale folder `dist/rtl-es-autoclaw-r1` (dated 23:24, same minute as the backup file) is still on disk; the history does not describe r1 separately |

## How it works today

**Hook placement.** [autoclaw-compat.mjs](../../app/harnesses/autoclaw/autoclaw-compat.mjs) inserts a `try` block immediately before the
`main.load.begin` trace that precedes the load of `main.cjs` in `dist/zwork-main-bootstrap.cjs`. The block requires `./rtl-es-autoclaw-r3/electron-hook.cjs`, builds `chatDocument =
file:///.../dist/renderer/zwork.html`, and registers `app.on('web-contents-created', ...)` for `contents.getType() === 'window'` (same generic approach as
QwenWork). The marker comment `/* RTL ES {...} */` is appended to the end of the file; restore replaces the whole file from the SHA-256-named backup.

**Runtime** ([electron-hook.cjs](../../app/inject/electron-hook.cjs)). Accepts only `file:` pages with the renderer's pathname, replaces `__RTL_TEXT_TARGETS__` in
[autoclaw-chat.css](../../app/harnesses/autoclaw/autoclaw-chat.css) with `profile.targets`, `insertCSS`, then `rtlEsApply(settings, faces, "", profile)` in isolated
world 1977; settings are polled every second from `resources\rtl-es-settings.json`.

**Direction targets** (`profile.targets`, quoted from the compat file):

- reply: `:is(.zwork-conversation-turn, .chat-messages) .markdown-body` and `p, h1-h6, ul, ol, li, blockquote, table, th, td` inside;
- sent text: `.msg-user-text-bubble .zwork-user-text`;
- composers: `.zwork-file-composer textarea.input-textarea` and `textarea.zwork-user-edit-textarea`;
- titles (these are **tagged**, unlike QwenWork): `.auto-designer-main-title`, `.zwork-session-title`, `[data-session-id] > span.truncate`;
- observer attributes: `class`, `data-session-id`.

CSS rules (all prefixed `:root[data-rtl-es-dir]`): `direction` with explicit `text-align: right/left` (this harness does not use `start`); `unicode-bidi: isolate`;
`.markdown-body pre/code` forced LTR; RTL `ul/ol` get `padding-right: 1.75em`. **Sent bubble:** `.msg-user-text-bubble > .markdown-body:has(> .zwork-user-text[data-rtl-es-dir="rtl"])`
is also set `direction: rtl; text-align: right` (and the LTR twin), so wrapped lines inside the right-hand bubble align correctly. **Titles:** in `auto`,
`[data-session-id] :is(.zwork-session-title, span.truncate)` get `unicode-bidi: plaintext`; in forced `rtl` they get `direction: rtl; unicode-bidi: isolate`.
**Tables:** `.zwork-markdown-table-scroll` scrolls horizontally inside the chat (`overflow-x: auto`); a table tagged RTL makes its wrapper `direction: rtl` so the
column order follows the dominant direction while each cell keeps its own; cells have `min-inline-size: 7ch` and `overflow-wrap: anywhere`.

**Font.** `--rtl-es-font` + `FontFace("RTL ES <preset>")`; `font-family: var(--rtl-es-font) !important` on every target (titles included); size/leading from
`--rtl-es-size`/`--rtl-es-leading` except headings and titles.

**Responsive width.** With `data-rtl-es-layout` set: the non-virtual list `.chat-messages:not(.chat-messages-virtuoso)` and each virtual row
`.chat-messages-virtuoso .chat-virtuoso-scroller [data-index]` get `padding-inline: max(clamp(12px, 2.5%, 24px), calc((100% - var(--rtl-es-width)) / 2))`;
the composer stack `.zwork-conversation-composer-stack > .zwork-file-composer` gets the same padding, and `.zwork-composer-column, .input-box` get
`inline-size: 100%; max-inline-size: var(--rtl-es-width)`. `fit` = `100%` leaves the 12 to 24 px gutter.

**Anchors the inspector requires** (`inspectAutoClaw`):

| Reason code | Required text | File |
|---|---|---|
| `autoclaw-view` | one `main.load.begin` trace immediately followed by a `require` of `main.cjs` relative to `__dirname`. Identifier names and ordinary formatting can vary. | `dist/zwork-main-bootstrap.cjs` |
| `autoclaw-view` | the local `renderer/zwork.html` path and a `.loadFile(…, {query: …})` call. The argument names can vary. | `dist/main.cjs` |
| `autoclaw-view` | a `div` with id `root` | `dist/renderer/zwork.html` |
| `autoclaw-layout` | JS files directly linked from `zwork.html` under `./assets/` collectively contain the message, editor, title, table and width hooks in `layoutHooks`. The filenames, hashes and split between linked bundles can vary. | renderer assets |

## Legacy and history

- **Timeline (history, file times).** 2026-11-23: install folder `AutoClaw2` found (build 2.5.3, files dated 2026-11-20). The owner's screenshots marked the header title, the Tasks title,
  the sent message, the reply, a table and the composer. Long answers made table columns and horizontal scrolling important. r1 was installed at 23:24, r2 at 23:33; the AutoClaw
  snapshot zip ([RTL-Font-Agent-Harness-AutoClaw.zip](../../archive/snapshots/RTL-Font-Agent-Harness-AutoClaw.zip)) is 23:28.
- **The first-line fix (r2).** Symptom: the sent bubble sat on the right, but **the second line of the text started from the left**. Setting direction on the inline
  `.zwork-user-text` was not enough because line alignment belongs to the block container; r2 detects on the inline element and aligns the block parent from the same result.
  This is in the source and in the installed copy (seen); the history records no visual feedback after it.
- **Why unpacked.** AutoClaw has no `app.asar`, so there is nothing to rewrite or protect; the same engine is simply loaded from a folder next to the bootstrap.
  (The history notes the unpacked route "worked" here and is closed for Codex only by `OnlyLoadAppFromAsar`.)
- **Width.** Virtual rows and the non-virtual container are targeted separately (the class names `chat-messages-virtuoso` and `chat-virtuoso-scroller` suggest a virtualised list, inferred); a wide table scrolls
  inside its own wrapper so it does not push the whole layout.
- **Update to 2.6.1.** The old bootstrap anchors still matched. In the main bundle, the literal `.loadFile(E,{query:S})` used by r2 had become `.loadFile(k,{query:w})`, inside a call that prepares the window and loads the page. The local `zwork.html` and the chat selectors were still present. The old guard returned `autoclaw-view` before inspecting the layout. Changing the literal to one new pair would fix only that build. r3 checks the structure and finds the required selectors in the scripts linked by the local page.
- **Old techniques that could be retried** if the bootstrap anchor disappears: because the app is a folder, the files under `resources\app\dist\renderer` are
  plain files; HTML injection into `dist/renderer/zwork.html` (`<link>` + `<script>`) would need no archive handling ([LEGACY 3.2/3.3](../LEGACY-APPROACHES.md#32-deepseek-rtl-es-v1-bat-that-edits-appasar),
  inferred, untested here); the generic hook needs only an early `require` in any main-process file ([LEGACY 5.C](../LEGACY-APPROACHES.md#c-the-anchor-moved-main-process-hook-cannot-be-placed)).
  No web-era scripts exist for AutoClaw.

## If a new version breaks it

1. Open the updated panel, select **AutoClaw**, and rescan the installation if needed. When it shows **Ready**, quit AutoClaw completely, choose **Apply settings**, then reopen AutoClaw. The panel reapplies the saved appearance preferences. The update removed r2 from the active bootstrap in 2.6.1, so reapplying was necessary.
2. For troubleshooting, run `node app/server/server.mjs status --harness autoclaw` and `node app/server/server.mjs check --harness autoclaw`. If the entry is missing, check the active install folder and whether the app packaging changed.
3. For `autoclaw-view`, inspect the bootstrap trace and the load of `main.cjs`, then the renderer path and loader. For `autoclaw-layout`, check the JS linked by the renderer page and compare `layoutHooks` with the selectors in the CSS. A new version with a compatible structure is picked up without changing the version list.
4. When the patch output changes, keep the hook folder and `patchRevision` in step. Old hook folders can remain on disk after restore. Validate with `check`, test apply and restore on a temporary copy, then update the version matrix, [AGENT-LOG.md](../AGENT-LOG.md), `testedVersion` and the Persian guides.

## Known limits and open items

- **Live appearance remains unverified on 2.6.1.** Check the sent multi-line bubble, header and Tasks titles, a wide table with Persian and English cells, composer and list near the scrollbar.
- A release that moves the bootstrap, changes the renderer or removes its layout hooks can still need an adapter update. Selector discovery currently covers local JS directly linked by the page.
- Titles are tagged, so in forced `rtl`/`ltr` mode they follow the forced direction (unlike QwenWork).
- Untested: asar-mode variant, HTML injection route.
