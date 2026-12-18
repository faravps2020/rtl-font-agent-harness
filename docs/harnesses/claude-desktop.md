# Claude Desktop (Chat, Cowork and Code)

Delivery kind `snippet`: **nothing in the app is modified**. The panel builds one JavaScript snippet that the user runs in the app's DevTools. Overview:
[README.md](README.md). Rules: [../CONTRIBUTING-AGENTS.md](../CONTRIBUTING-AGENTS.md).

## Identity

| Field | Value |
|---|---|
| Product / registry id | Claude Desktop for Windows, Chat, Cowork and Code views / `claude` |
| Delivery kind | `snippet` (state `snippet`, delivery `snippet`) |
| Executable | `app\Claude.exe` inside the MSIX (file on disk is `claude.exe`; matching is case-insensitive) |
| Package | MSIX `Claude`, publisher id `pzs8sxrjxfjjc`, Application Id `Claude`, alias `claude-desktop.exe`; folder `Claude_<4-part version>_x64__pzs8sxrjxfjjc`; `Get-AppxPackage` `SignatureKind: Developer` (seen) |
| Package name, entry | `app.asar` `package.json` name `@ant/desktop` (checked by `check`), version `^\d+\.\d+\.\d+` |
| How the install is discovered | PowerShell `Get-AppxPackage -Name Claude` (family `Claude_pzs8sxrjxfjjc`) -> `InstallLocation\app`; fallback: HKCU `...\AppModel\Repository\Packages` key `PackageRootFolder`; override `RTL_ES_CLAUDE_DIR`. Verified by [msix.mjs](../../app/server/msix.mjs): folder-name regex, `AppxManifest.xml` has `<Identity ... Name="Claude"` and `<Application Id="Claude" ... Executable="app\Claude.exe"`, and `app\Claude.exe` plus `resources\app.asar` exist |
| Fuses / ASAR integrity | `Claude.exe`: EnableEmbeddedAsarIntegrityValidation = 1, OnlyLoadAppFromAsar = 1, RunAsNode = 0 (seen). The exe embeds SHA-256 integrity for **both** `resources\app.asar` and `resources\ion-dist.asar` (seen). A file patch is therefore impossible, and not needed |
| Admin rights | not needed. Read access to `WindowsApps\...\app` works for normal users (seen); write is TrustedInstaller/SYSTEM only. The history notes that the MSIX query once returned an access error and `missing` from a restricted session (environment, not the app) |
| `patchRevision` / `testedVersion` | **4** (snippet revision) / `18.35363.2.0` ([install.mjs](../../app/server/install.mjs)) |
| Installed 2026-11-27 (seen) | **6.28899.6.0** (`app.asar` `package.json` 6.28899.6), package files dated 2026-11-24 15:20; `status` state `snippet`; `check` builds a 162 087-byte snippet |
| Sizes (seen) | `app.asar` 100 550 590 B; `ion-dist.asar` 224 731 610 B (contains the bundled claude.ai web client: `index.html` plus about 6 700 files under `assets/v1`) |
| Settings | `%LOCALAPPDATA%\RTL Font Agent Harness\claude-settings.json`; the snippet carries a copy of the settings and the font as base64, so the app never reads a file |

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 18.35363.2.0 | r4 | DevTools snippet with Chat, Cowork and Code targets | Codex (GPT-6) | 2026-12-07 | Installed renderer inspected. `check` and Chromium fixtures pass. |
| 6.28899.6.0 | r3 | DevTools snippet (renderer.js + claude-renderer.js + claude-chat.css) | Claude (Claude Code, Sonnet 5.5) | 2026-11-27 | Installed on owner's machine. `status` `snippet`, `check` passes (162 087 B). No code changed. Static check: every selector string the snippet uses occurs in the bundled `ion-dist.asar` of this build (see Known limits). **Not visually verified** on this version |
| 6.6395.0.0 | r3 | DevTools snippet (renderer.js + claude-renderer.js + claude-chat.css) | Codex (OpenAI Codex/ChatGPT agent, inferred from chat-history links) | 2026-11-22 | `testedVersion`. Source files dated 2026-11-22 17:31 to 18:42 (seen), identical to today's apart from import paths. History: after the changes the owner saw received and sent bubbles in Vazirmatn and the right-hand spacing fixed; later a saved snippet was simply re-run to recover the styling. Revisions r1 and r2 are not recorded |

## How it works today

**Pipeline.** Panel -> `POST /api/claude-snippet` -> `buildClaudeSnippet()` in [claude.mjs](../../app/harnesses/claude/claude.mjs): one IIFE containing
[renderer.js](../../app/inject/renderer.js) (the shared engine), [claude-renderer.js](../../app/harnesses/claude/claude-renderer.js) (`rtlEsClaude`), the settings JSON, the font faces
as base64 and [claude-chat.css](../../app/harnesses/claude/claude-chat.css) as a string; syntax-checked with `new vm.Script`. A second request (`reset: true`) returns only
`globalThis[Symbol.for("rtl-es-claude")]?.();`.

**User steps** (from the history; needs a real run to confirm after each UI change):
1. Panel: set direction, font, width -> **Copy appearance code**.
2. Claude: Help -> Troubleshooting -> **Enable Developer Mode...**, restart Claude.
3. Open a conversation in **Chat and Cowork** or **Code** and press `Ctrl+Alt+I` inside it. The conversation's right-click menu can also open **Inspect Element**.
4. DevTools -> Sources -> Snippets -> New snippet -> paste -> `Ctrl+S` -> `Ctrl+Enter`.
5. After a full reload or restart run the saved snippet again (`Ctrl+Enter`). New settings: paste the new code over the old snippet. Revert: run **Copy restore code** in a separate snippet.

**Guards inside `rtlEsClaude`.** The snippet runs in the top-level `https://claude.ai` conversation renderer. It accepts the new chat page, active Chat and Cowork conversations, project conversations, and Code routes. The `navigatesuccess` and `popstate` events keep styling active across navigation within a renderer and deactivate it on other routes. The CSS uses `document.adoptedStyleSheets`. Repeated runs replace the previous sheet. The response counts matching messages and editors. An empty conversation can legitimately have zero messages.

**Direction targets** use the Chat, Cowork and Epitaxy transcript columns:

- replies: `pane` + `.standard-markdown`, `.progressive-markdown`, `[data-testid="assistant-message"]` or (Code) `.epitaxy-markdown`, `.prose`, `[data-engine-markdown]`, each with `p, h1-h6, ul, ol, li, blockquote, table, th, td`;
  also `[data-transcript-engine-root] p[dir="auto"].whitespace-pre-wrap`;
- sent: `[data-testid="user-message"].whitespace-pre-wrap`, `[data-testid="user-message"]` children (`p, ul, ol, li, blockquote, .cds-user-message-body`) and `.cds-user-message-body`;
- composer: the active editor inside the Chat, Cowork or Code composer, including `[data-text-editor]`, contenteditable fields, and textareas;
- the observer recognizes conversation/editor marker changes and newly rendered messages.

**Direction / font / width** ([claude-chat.css](../../app/harnesses/claude/claude-chat.css), all under `html[data-rtl-es-claude]`): `data-rtl-es-dir` gives `direction`, `text-align: start`,
`unicode-bidi: isolate`; `font-family: var(--rtl-es-font) !important` on the targets (when a font is chosen), `code, kbd, samp` keep `var(--font-mono, ...)`; lists `padding-inline: 1.6em 0`;
`pre, code, kbd, samp, .katex, .monaco-editor, .mermaid` inside the pane forced LTR. Width uses the app's `--transcript-width`, `--transcript-measure` and `--chat-column-measure` variables.
Wide uses the chosen pixels. Fit uses the available container width minus a gutter. The markers `data-rtl-es-claude`, `-font`, `-dir`,
`-layout` and the `--rtl-es-*` variables on `<html>` are what `deactivate()` removes.

## Legacy and history

- **Why a snippet.** The Claude UI is the claude.ai web client, shipped inside `resources\ion-dist.asar` (seen) and shown at the origin `https://claude.ai` (seen in the guard); both archives are covered by the
  integrity fuse, so the project does not patch files. The snippet is the "DevTools snippet as a last resort" of
  [LEGACY 5.C item 7](../LEGACY-APPROACHES.md#c-the-anchor-moved-main-process-hook-cannot-be-placed): no file change, but it must be re-run after every reload.
- **Web-era prehistory (claude.ai in a browser, not the desktop app).** Stylus `claude.ai2` (2025-02, re-saved 2026-05: `.font-claude-message p`, `.font-styrene p`,
  `.headers-v2.markdown.prose`, static RTL on all) and Tampermonkey `claude-ai-rtl.user.js` v2.1.0 (2026-09-18: any Arabic char in the first 80 characters, `.standard-markdown`,
  `[data-testid="user-message"] p`, `.tiptap.ProseMirror`) - [LEGACY 3.7 and 3.8](../LEGACY-APPROACHES.md#38-tampermonkey-userscripts) and the selector table in
  [4.3](../LEGACY-APPROACHES.md#4-techniques-that-were-used-in-more-than-one-place). Their hashed or older classes died; the current snippet uses `data-testid`/`data-*` hooks and the `epitaxy` names.
- **Snippet evolution.** The owner first confirmed Vazirmatn in both Code message bubbles. r3 allowed Code and Cowork route prefixes. r4 adds the current Chat and Cowork conversation routes, text editor and width variable.
- **6.6395.0.0 to 6.28899.6.0.** The package changed on 2026-11-24 (files 15:20). The snippet code did not change (identical to the 2026-11-22/23 snapshot, apart from import paths).
  Because the web client travels inside the app package, a new Desktop version can ship a new UI build (inferred); the static string check below is the only evidence for 6.28899.6.0.
- **Ideas not tried:** launching Claude with a Chromium debug port to inject the same code automatically (fuses allow neither `--inspect` nor RunAsNode; the Chromium flag itself is **unverified** and
  exposes the app to local processes); a Tampermonkey-style loader is irrelevant to the desktop shell.

## If a new version breaks it

1. `status --harness claude` and `check --harness claude`. Errors: "Unrecognized Claude Desktop archive." (package name no longer `@ant/desktop` or version pattern), state `missing` or "This location is not a verified
   desktop harness installation." (package folder regex, manifest `Identity Name="Claude"` / `Application Id="Claude" Executable="app\Claude.exe"`, or the files moved; a new publisher id would also break discovery).
2. Run the snippet in the real app. Messages:
   - "Open DevTools for the Claude conversation view, ..." -> `location.origin` is not `https://claude.ai`; open DevTools on the conversation frame, or the app changed its origin (update the guard).
   - "Open a Claude Chat, Cowork, or Code conversation ..." -> compare `location.pathname` with `conversationRoute`.
   - Return value `{ messages: 0, editors: 0 }` or no visible change -> selectors drifted. Re-find in Elements: transcript pane (`chat-column`, `epitaxy-chat-panel`, `data-epitaxy-transcript-region`,
     `epitaxy-virtual-transcript`), reply markdown (`standard-markdown`, `progressive-markdown`, `epitaxy-markdown`, `data-engine-markdown`), user message (`user-message`, `cds-user-message-body`), editors
     (`code-prompt-input`, `chat-input`, `ChatComposerEditor`), width variables (`--transcript-width`, `--transcript-measure`, `data-transcript-width`). A fast static pre-check: search the new
     `resources\ion-dist.asar` (use `readArchive`-style header reading; it is an ASAR) for each string, as done on 2026-11-27.
3. If Help -> Troubleshooting -> Enable Developer Mode disappears, DevTools is gone and the snippet route is dead: look at [LEGACY 5.D](../LEGACY-APPROACHES.md#d-archive-protected-asar-integrity-fuse-on) (native settings, remote-debugging idea).
4. Edit [claude-renderer.js](../../app/harnesses/claude/claude-renderer.js) / [claude-chat.css](../../app/harnesses/claude/claude-chat.css); remember the shared engine [renderer.js](../../app/inject/renderer.js) is embedded too, so engine edits change this snippet.
5. Bump `patchRevision` for the snippet when the generated code changes (the panel shows it as the revision), update `testedVersion` after a real visual run, add the matrix row, a [../AGENT-LOG.md](../AGENT-LOG.md) entry, and
   the Claude lines in [PROJECT-CHAT-HISTORY.md](../PROJECT-CHAT-HISTORY.md) and [README.fa.md](../README.fa.md).

## Known limits and open items

- **Not visually verified on 6.28899.6.0.** `check` only builds the text of the snippet. Needed: Code and Cowork conversation, sent multi-line bubble, reply with list, table and code block, composer, narrow and wide.
- **Static string check (2026-11-27, seen).** In `resources\ion-dist.asar` of 6.28899.6.0 (6 263 scanned files) each of these occurs: `epitaxy-chat-panel`, `data-epitaxy-transcript-region`, `epitaxy-virtual-transcript`,
  `data-transcript-engine-root`, `cds-user-message-body`, `code-prompt-input`, `ChatComposerEditor`, `--transcript-measure`, `--transcript-width`, `data-transcript-width`, `progressive-markdown`, `standard-markdown`,
  `data-engine-markdown`, `epitaxy-markdown`, `chat-column`, `assistant-message`, `user-message`, `local_sessions`, `cowork_sessions`, `epitaxy-root`. This proves the names exist, not that they sit on the same elements as before.
- The snippet must be re-run after every full reload or restart; there is no automatic start. Developer Mode must stay enabled.
- Visual verification of r4 in Claude Desktop is pending. A full reload or separate conversation renderer requires running the saved snippet again.
- `fit` relies on container-query units (`100cqi`); older engines would ignore it (inferred).
- The history's note that the MSIX query once failed with an access error was environment-specific; today's `status` works from a normal shell.
