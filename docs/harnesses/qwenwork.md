# QwenWork (desktop chat)

Delivery kind `patch`, and the only one that needs administrator rights, because the app lives in `C:\Program Files`. Overview:
[README.md](README.md). Rules: [../CONTRIBUTING-AGENTS.md](../CONTRIBUTING-AGENTS.md).

## Identity

| Field | Value |
|---|---|
| Product / registry id | QwenWork desktop ("QwenWork Desktop Chat" profile) / `qwenwork` |
| Delivery kind | `patch` (asar append + one edited file) |
| Executable | `QwenWork.exe` (helpers `qwenworkhelper.exe`, `vm-elevator.exe`; the folder above also has `Launcher.exe`, `Updater.exe`, `updater.cfg`) |
| Package name, entry | `qwen-work`, `main: out/main/index.js`; accepted versions `/^2\.\d+\.\d+$/` |
| Hook target / archive folder | `out/main/index.js` / `out/main/rtl-es/` |
| Install location (seen) | `C:\Program Files\QwenWork\2.0.0-26111901` (system install, `resources\install-type.json` = `{"installType":"system"}`). `versionedFolder: true`: the build folder name changes with updates |
| Discovery | `RTL_ES_QWENWORK_DIR`, remembered path, running process, registry, shortcuts, then every `QwenWork\<x.y.z[-build]>` sub-folder under `Program Files` and `%LOCALAPPDATA%\Programs`; with several candidates the running one wins |
| Fuses / ASAR integrity | `QwenWork.exe` (8-fuse wire): EnableEmbeddedAsarIntegrityValidation = 0, OnlyLoadAppFromAsar = 0, RunAsNode = 1 (seen). `embeddingDisabled()` is true |
| Admin rights | **Yes for install and restore**: `withLock` needs write access to `resources\` ("Write access to the application resources folder is required."). Start the panel with Run as administrator, close QwenWork fully first. Saving settings afterwards needs no admin (see below) |
| `patchRevision` / `testedVersion` | **7** / `2.1.0` ([install.mjs](../../app/server/install.mjs)). Archive limit 768 MiB |
| Active Windows build (2026-12-03) | Package `2.1.0`, folder `2.1.0-26120204` selected from `updater.cfg`, original archive 516,431,189 B |
| Installed 2026-11-27 (seen) | package **2.0.0**, build folder `2.0.0-26111901`, patch **r5** (`revision 5`), backup `resources\app.asar.rtl-es-d5fc5f67...e598.bak` verified. Was r4 until the owner applied r5 from the panel at 2026-11-27 23:22 (file time of the patched asar) |
| Sizes (2.0.0 with r5) | Original `app.asar` 451 514 575 B (430.6 MiB), patched 452 588 342 B |
| Settings file read at run time | `%LOCALAPPDATA%\RTL Font Agent Harness\qwenwork-settings.json` (or under `RTL_ES_STATE_DIR`), read directly by the hook. No `rtl-es-settings.json` is written into the app |

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 2.1.0 (build 26120204) | r7 | asar patch + styling for the follow-up question form | Codex (GPT-6) | 2026-12-06 | `check` passes. The applied r6 is eligible for upgrade in the panel. |
| 2.1.0 (build 26120204) | r6 | asar patch + electron-hook and updater-aware discovery | Codex (GPT-6) | 2026-12-03 | Superseded by r7. Active build reports `ready` and `check` passes. Apply and exact restore passed on a temporary copy. r6 also builds against 2.0.0. Live appearance awaits panel apply |
| 2.0.0 (build 26111901) | r5 | asar patch + electron-hook | Claude (Claude Code, Sonnet 5.5) | 2026-11-27 | Superseded by r6. Sidebar task titles in Pinned and Projects now styled (selector no longer pinned to section `none`). Applied by the owner 23:22. `status` installed, backup verified, `check` passes (452 588 342 B). Not yet visually verified in the running app |
| 2.0.0 (build 26111901) | r4 | asar patch + electron-hook | Codex (OpenAI Codex/ChatGPT agent, inferred from chat-history links) | 2026-11-23 | Superseded by r5. Sent-bubble font, list indent and right gutter, header and Recent titles. The snapshot zip of 2026-11-23 22:18 has `patchRevision 4` (seen). Visual confirmation of the two titles after r4 is not recorded in the history |
| 2.0.0 (build 26111901) | r1 | asar patch + electron-hook | Codex (OpenAI Codex/ChatGPT agent, inferred from chat-history links) | 2026-11-23 | First patch, tried on a throw-away test copy at 19:55 (about 1.04 GB, folder removed 2026-11-27). The first patch of the real install followed at 20:31 (backup file time); its revision is not recorded. Superseded |

r2 and r3 are not recorded in the history or on disk, so they have no rows. The patch was rebuilt in place each time; only the newest
asar and the first backup exist.

## How it works today

**Active build.** QwenWork keeps versioned folders next to `updater.cfg`. Discovery uses the verified folder named by `currentVersion` before a remembered path to an older build. Explicit CLI or environment paths still override automatic discovery. A path selected manually in the open panel can be used until the next scan.

**Hook placement.** The adapter inserts a `try` block immediately before the unique `module.exports = require("./entry-app")` assignment in `out/main/index.js`. This is the application branch in the inspected builds. The hook constructs the URL of `out/renderer/index.html` from `__dirname` with Node's `node:path` and `node:url`. [qwenwork-compat.mjs](../../app/harnesses/qwenwork/qwenwork-compat.mjs)

```js
require("electron").app.on("web-contents-created", (_event, contents) => {
  if (contents.getType() === "window") attachChatStyle(contents, () => chatDocument, "", <profile JSON>);
});
```

No app-specific window factory is needed. If the block throws, it only logs `[RTL ES] Unable to initialize QwenWork chat styling:` and the app runs unstyled.

**Runtime** ([electron-hook.cjs](../../app/inject/electron-hook.cjs)). `dom-ready` -> accept only `file:` pages whose pathname equals the renderer
document, replace `__QWEN_TEXT_TARGETS__` in [qwenwork-chat.css](../../app/harnesses/qwenwork/qwenwork-chat.css) by `profile.targets`, `insertCSS`, then
`rtlEsApply(settings, faces, "", profile)` in isolated world 1977. The settings file is watched every second.

**Direction targets** (`profile.targets`, selectors quoted from the compat file):

- assistant: `:is([data-assistant-message-id], [data-slot="message-body"]) :is([data-slot="markdown"], [data-slot="message-rich-text"])` and its
  `p, h1-h6, ul, ol, li, blockquote, table, th, td, [data-slot="markdown-paragraph"]`;
- sent text, three UI paths: `[data-conversation-user-text]` (chat), `[data-slot="session-user-query"] [data-slot="session-user-text"]` (sessions),
  `.qw-im-own-message-colors [data-slot="message-content"]` (messenger), plus the same prose children;
- composer: `[data-voice-input-target="chat-input"][contenteditable="true"]` or `[data-slot="composer-editor"]` (`textarea`, `contenteditable`,
  `plaintext-only`) and `p, li, ul, ol, blockquote` inside;
- the observer watches attributes `class`, `data-assistant-message-id`, `data-slot`, `data-conversation-user-text`, `data-voice-input-target`, `contenteditable`.

Tagging (`data-rtl-es-dir`) and CSS (`direction`, `text-align: start`, `unicode-bidi: isolate`) as in
[README.md](README.md#what-all-patchable-harnesses-share). `pre`/`code` are forced LTR. RTL lists inside `[data-chat-container]`,
`[data-slot="session-scroll"]` or `.qw-im-message-list` get `padding-inline-start: 1.75em` so outside markers do not slide under the scrollbar.

**Follow-up question form.** The active and inline session question share `data-slot="session-question"`, with the prompt in the panel's `legend`. r7 applies the panel font and text direction to that prompt, the question heading, option labels and descriptions, custom inputs and answered records. Auto direction prefers RTL when a field contains Persian, even when it begins in English. English-only fields keep LTR. The renderer permits text in the question option buttons and CSS places the option number at the right whenever its text is RTL. Navigation, submit and skip remain native controls.

**Titles (CSS only, not tagged).** Font: `[data-refreshed-window-header] .font-chat-title :is(.truncate, [role="textbox"])` and
`[data-section-id] [data-task-entry-id] [data-slot="list-label-text"]`. When direction is `auto` the same two selectors get `unicode-bidi: plaintext`
so each title follows its own first letter; with forced `rtl`/`ltr` titles only change font. The r5 point: in the installed bundle every sidebar task
row is the same component (`data-task-entry-id` on the row) inside a section wrapper carrying `data-section-id`; the ids are `__pinned_section__`,
`__projects_section__`, and anything else is treated as Recent (`none`) (seen in `App-*.js`, 2026-11-27). Pinning the selector to `="none"` therefore only
styled Recent.

**Font.** `--rtl-es-font` + `FontFace("RTL ES <preset>")`; `font-family: var(--rtl-es-font) !important` on all targets and, for sent messages, on every formatted
child (`div, p, span, a, mark, strong, b, em, i, del, s, li, blockquote`) except `pre/code/kbd/samp/svg/button/[role=button]/[aria-hidden]`, because those
children carry their own typography. Size and leading from `--rtl-es-size`/`--rtl-es-leading` (headings excluded from the size rule).

**Responsive width.** `max-width: min(100%, var(--rtl-es-width))` on `[data-chat-container] > div[style*="max-width"]`,
`div.mx-auto[style*="max-width"]:has([data-voice-input-target="chat-input"])`, `[data-slot="session-feed-content"]`, `[data-slot="session-home-composer"]` and the
composer wrapper; `padding-right: 12px` on the chat column and session feed so the scrollbar does not cover text. `fit` = `100%`.

**Anchors the inspector requires** (`inspectQwenWork`):

| Reason code | Required structure | File |
|---|---|---|
| `qwenwork-view` | Unique export of `./entry-app` or `./entry-app.js`, allowing varied whitespace and quotes | `out/main/index.js` |
| `qwenwork-view` | Application entry exists | `out/main/entry-app.js` |
| `qwenwork-view` | A path factory resolves `../renderer/index.html` under `__dirname` and is passed to `.loadFile()` | `out/main/main.js` |
| `qwenwork-view` | A root `div` with `id="root"` | `out/renderer/index.html` |
| `qwenwork-layout` | Chat container, user and assistant markers, voice text input, IM own-message style, session and IM body slots, Markdown and composer slots | Across the JavaScript bundles under `out/renderer/assets/` |

Sidebar and title hooks are used by the CSS. Inspect `data-section-id`, `data-task-entry-id`, `data-slot="list-label-text"`, `data-refreshed-window-header` and `.font-chat-title` when those areas drift.

## Legacy and history

| Rev | What changed |
|---|---|
| r1 | First patch (test copy 19:55; the real install was first patched at 20:31, revision not recorded): generic `web-contents-created` hook, local-document guard, responsive width and received-message font (inferred from the owner's first feedback, which said width and received font were fine). |
| r2, r3 | Not recorded. |
| r4 | Owner feedback: width and received font fine, **sent message text still not in the chosen font**, because child nodes of the sent bubble have their own typography. r4 targets chat, session and messenger paths plus formatted children and excludes code, icons, buttons. Also: list marker no longer under the scrollbar (12 px right gutter, `1.75em` logical-start indent) and Vazirmatn plus auto bidi for the header title and Recent items. |
| r5 | Owner's screenshot (2026-11-27): tasks inside **Projects** and **Pinned** kept the old font and bidi. r4 selectors were limited to `[data-section-id="none"]`; r5 uses `[data-section-id]` for both the font and the `plaintext` rules. Project names (`[data-project-id]`) are still untouched. |
| r6 | QwenWork 2.1.0 kept the patched 2.0.0 build on disk and installed a fresh build folder. The saved path picked the old build. Forcing the new folder exposed `qwenwork-layout` because r5 expected hooks in `App-*.js` and `builtin-skill-provisioning-controller-*.js`. In 2.1.0 they appear across `mermaid-2K7CK3J4-BIho8cA7.js` and `default-contributions-iqxoGTRJ.js` among other chunks. r6 checks the renderer directory by marker and avoids the old fixed indentation, path-factory name, and `import_node_url` / `import_node_path` aliases. |
| r7 | The reported docked card came from the `session-question` component in the 2.1.0 renderer. Its prompt and options sit outside the message selectors. Option text is inside buttons, so the common direction walker needed an exception scoped to that slot. |

Artifacts: snapshot [RTL-Font-Agent-Harness-QwenWork.zip](../../archive/snapshots/RTL-Font-Agent-Harness-QwenWork.zip) (2026-11-23 22:18, r4;
its `qwenwork-chat.css` differs from today's only in the title selector), the 2026-11-23 test copy (deleted: lesson, create test copies with
`mkdtemp` in the OS temp folder and delete them in `finally`). There is no QwenWork-specific prehistory: the web Tampermonkey script for
`chat.qwen.ai` uses another DOM (`.qwen-markdown-*`, `.message-input-textarea`), see [LEGACY 3.8](../LEGACY-APPROACHES.md#38-tampermonkey-userscripts)
and [4.3](../LEGACY-APPROACHES.md#4-techniques-that-were-used-in-more-than-one-place).

Old techniques that could be retried if the `entry-app` anchor disappears: HTML injection into `out/renderer/index.html` (it is inside the asar and has a
`<div id="root">`; needs only `</head>`, [LEGACY 3.2/3.3](../LEGACY-APPROACHES.md#32-deepseek-rtl-es-v1-bat-that-edits-appasar)) at the cost of live settings
(inferred, untested; CSP not checked); a different main-process anchor with the same generic `web-contents-created` listener
([LEGACY 5.C](../LEGACY-APPROACHES.md#c-the-anchor-moved-main-process-hook-cannot-be-placed)).

## If a new version breaks it

1. After a QwenWork update, run `node app/server/server.mjs status --harness qwenwork` and `check --harness qwenwork`. Compare the path against `currentVersion` in `updater.cfg`. `installVersion` records the initial build. In the panel, refresh and apply to the new build when it is ready. Saved settings follow the harness across build folders.
2. An unsupported product can indicate a changed package name (`qwen-work`), main entry or archive size. Numeric major, minor and patch versions with optional suffixes pass the version format check. Inspect the new package and entry before changing the guard.
3. For `qwenwork-view`, check the application export and renderer-load chain in the table above. If the application entry moves, find a unique hook point that runs before the chat window is created.
4. For `qwenwork-layout`, search the renderer bundles and inspect the relevant views for any changed DOM markers. Update the CSS, profile targets and compatibility check together.
5. When only one area is unstyled (like r4 for sections), search the renderer bundles for the component props (`"data-task-entry-id"`, `"data-section-id"`, section ids)
   and fix [qwenwork-chat.css](../../app/harnesses/qwenwork/qwenwork-chat.css). CSS-only edits still need a **`patchRevision` bump** (r5 was exactly that), because the CSS lives in the archive.
6. Validate: `check --harness qwenwork` (in memory, no admin), then try on a copy in the OS temp folder. Applying to the live install needs Run as administrator and the owner's go-ahead.
7. Update `testedVersion` (version, mention the build folder in the matrix), add the matrix row, an entry in [../AGENT-LOG.md](../AGENT-LOG.md), and the QwenWork lines in
   [PROJECT-CHAT-HISTORY.md](../PROJECT-CHAT-HISTORY.md) and [README.fa.md](../README.fa.md).

## Known limits and open items

- **r7 awaits visual verification in the live QwenWork window.** Check the docked question, especially mixed question text, long options and custom answers. General checks also include Pinned, Projects and Recent titles with Persian, English and mixed names, the window header title, sent multi-line bubble,
  RTL list near the scrollbar, wide table, narrow and wide widths.
- Project names themselves (`[data-project-id]`) are not styled; ask the owner whether they want that.
- Header/sidebar titles are font and `unicode-bidi: plaintext` only, so with forced `rtl`/`ltr` they are not forced (by design of the CSS, seen).
- The 12 px right padding is static; very narrow windows were not tested.
- The panel's launch uses `QwenWork.exe` in the selected build folder; whether the root `Launcher.exe` starts a newer folder after an update is unverified.
- Install and restore are the only operations needing elevation; if the panel was not started as administrator the error is the generic write-access message.
- HTML injection remains an untested fallback.
