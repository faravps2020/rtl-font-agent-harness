# Legacy RTL / font / width experiments (read-only history)

These are copies of the owner's earlier experiments, kept so that an old technique can be recalled when a new
harness version breaks the current patch. **Nothing here is used by the app.** Do not edit these files; if you
want to try an idea again, copy it somewhere else first. The analysis lives in
[`..\..\docs\LEGACY-APPROACHES.md`](../../docs/LEGACY-APPROACHES.md) (read that first).

The originals stay untouched outside this project. Copied on 2026-11-27; files were copied byte-for-byte except where noted.

| Folder | What it is | Era (file dates) | Notes |
|---|---|---|---|
| `antigravity-rtl-es-v1\` | First panel prototype for Antigravity Desktop 2.x Hub (patches `app.asar`, main-process hook). Direct ancestor of today's panel. | 2026-11-20 to 21 | `asar.mjs`, `chat.css`, `hub-compat.mjs` are byte-identical to the current project files. Not copied: `RTL-Font-Agent-Harness.zip` (2 MB, 22 Nov snapshot with DeepSeek support), `offline-fonts.js` (400 KB base64 fonts), `fonts\*.woff2`. Font licences are in `fonts-licenses\`. |
| `deepseek-rtl-es-v1\` | `.bat` + embedded PowerShell that edits DeepSeek Harness `app.asar` (HTML injection of a script and a stylesheet). v1.1.0 in the folder; `v1.0.0-from-zip\` holds the older assistant-only version found in `DeepSeek-RTL-Tools.zip`. | 2026-10-22 | `Restore-Original-UI.bat` differs from `Apply-Persian-RTL.bat` by one line (`DSH_RTL_MODE`). |
| `deepseek-rtl-es-v2\` | "V2.1" `.bat` (payload runs under the app's own exe with `ELECTRON_RUN_AS_NODE`) plus the Cordis-style client plugin form of V2 in `plugin\`. | 2026-11-10 | The original V2 *preload* patch is not in the files; only its marker is known (see the analysis doc). |
| `deepseek-font-and-rtl-rm1-v1\` | Earliest DeepSeek Harness client plugin (`@local/font-and-rtl`): font picker + auto direction, settings UI injected into Settings. | 2026-11-03 | Loads Vazirmatn from Google Fonts at runtime (needs network). |
| `deepseek-ai-rtl-plugin\` | Third-party "AI RTL" DeepSeek Harness plugin (All Rights Reserved, personal use only). | build 2026-10-12 | **Only `NOTES.md`** (our own summary) is kept. The vendor's files (including `LICENSE`) were removed from this project because the licence forbids copying and distribution. The full original stays in the owner's folder outside this project. |
| `cursor\` | Note + the few chat-width rules extracted from a hand-edited Cursor `workbench.desktop.main.css`. | CSS file dated 2025-04-25 | The 935 KB file itself is not copied; its RTL-relevant content could be isolated (it is just one variable). |
| `stylus\` | `antigravity-rtl.css` (182-byte probe, not a real stylesheet) and the NotebookLM userstyle as a sample of the CSS-only technique. | 2026-06-06 / 2025 | The `stylus-*.json` backups are private and were NOT copied. |
| `tampermonkey\` | Four userscripts decoded from a Tampermonkey export (Gemini, Claude.ai, Qwen Chat, DeepSeek web). | export 2026-09-18 | The export stores each script base64-encoded. The YouTube script and all Tampermonkey settings were left out. |

Deliberately NOT archived: `ZeroOmega\` (proxy settings, private and not read), all `stylus-*.json` backups, the
personal prompt/URL text files under `Stylus\0 Stylus (Desktop Backup)\`, `node_modules`, `package-lock.json`,
and large binaries.
