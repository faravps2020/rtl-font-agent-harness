# RTL Font Agent Harness — documentation index

A Windows tool that makes desktop **AI agent harnesses** (T3 Code, Hermes Agent, Antigravity, DeepSeek Harness, QwenWork, AutoClaw, Claude Desktop,
Codex Desktop, Kimi, Gemini, OpenCode, Cursor, Kiro, WorkBuddy AI) support **Persian / RTL text, a Persian font and a responsive chat width** where the app supports the relevant settings. The panel includes browser setup guidance for Gemini and can detect and launch Craft Anything.
You start it with `Start-RTL-Panel.cmd`; everything else happens in the browser panel it opens.

New here? Start with the project landing page: [README.md](../README.md) (English) or [README.fa.md](../README.fa.md) (فارسی).

## For users

| I want to… | Read |
|---|---|
| Use the panel (Persian guide) | [README.fa.md](README.fa.md) |
| Use the panel (one line) | `Help.txt` in the project root |
| Read the Persian guide on GitHub in Vazirmatn | [github-vazirmatn.user.css](github-vazirmatn.user.css) — optional Stylus userstyle (GitHub strips custom fonts from READMEs) |
| Add my language to the panel | [TRANSLATING.md](TRANSLATING.md) |

Requirements: Windows, Node.js 20+, no npm packages. Everything the panel stores for you lives in
`%LOCALAPPDATA%\RTL Font Agent Harness` (settings, remembered paths, interface language).

## For developers and AI agents

**Read these before changing anything.** The rules are mandatory: [CONTRIBUTING-AGENTS.md](CONTRIBUTING-AGENTS.md).

| Document | What it gives you |
|---|---|
| [CONTRIBUTING-AGENTS.md](CONTRIBUTING-AGENTS.md) | Mandatory bookkeeping: log entries, version matrices, verification, safety. |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the panel, installer, patches and injected code fit together. |
| [harnesses/](harnesses/README.md) | One page per harness: identity, **version matrix (who did what, on which app version)**, how RTL / font / width work today, legacy approaches, what to do when a new version breaks it. |
| [LEGACY-APPROACHES.md](LEGACY-APPROACHES.md) | How RTL, fonts and width were done **before** (Stylus, userscripts, `.bat` ASAR patchers, Cordis plugins, early panel) so old ideas can be retried when an app changes. |
| [AGENT-LOG.md](AGENT-LOG.md) | Chronological log: which agent did what, when, and what was verified. |
| [PROJECT-CHAT-HISTORY.md](PROJECT-CHAT-HISTORY.md) | Persian working history, troubleshooting and test results. |

Check the docs are consistent with the code:

```powershell
node app/tools/verify-docs.mjs
```

## Folder map

```text
README.md / README.fa.md   project landing page (English / فارسی)
Start-RTL-Panel.cmd        the only thing a user needs to run
Help.txt                   one-line English instructions
app/
  server/                  local HTTP server, install discovery, ASAR reader/patcher, MSIX helper, state files
  harnesses/<id>/          per-harness compatibility modules + stylesheets (one folder per supported app)
  inject/                  code copied INTO patched apps: electron-hook.cjs, renderer.js, chat.css, config.cjs, font catalog
  panel/                   the browser UI: index.html, panel.css, panel.js, i18n/*.json
  fonts/                   bundled open-licence Persian fonts (TTF + licences), installed for your Windows account on first run
  tools/                   maintenance scripts (verify-docs.mjs)
docs/                      this documentation
  screenshots/             panel screenshots used by the README files
  github-vazirmatn.user.css  optional Stylus userstyle: shows GitHub Markdown in Vazirmatn
archive/
  snapshots/               older zipped builds of this panel (QwenWork, AutoClaw, Kimi eras)
  legacy/                  frozen earlier experiments (read-only history, see its README)
```

## Command line

```powershell
node app/server/server.mjs status --harness qwenwork       # detect + state (read-only)
node app/server/server.mjs check  --harness qwenwork       # build the patch in memory and validate (read-only)
node app/server/server.mjs install --harness deepseek --path "D:\Apps\DeepSeek Harness"
node app/server/server.mjs restore --harness antigravity
node app/server/server.mjs fonts [status|install|reinstall|uninstall]   # per-user Persian fonts, see ARCHITECTURE.md
```

Environment variables: `RTL_ES_STATE_DIR` (user data folder), `RTL_ES_PORT` (fixed panel port),
`RTL_ES_NO_BROWSER=1` (do not open the browser), and per-harness install overrides `RTL_ES_INSTALL_DIR` (Antigravity),
`RTL_ES_DEEPSEEK_DIR`, `RTL_ES_QWENWORK_DIR`, `RTL_ES_AUTOCLAW_DIR`, `RTL_ES_OPENCODE_DIR`, `RTL_ES_CURSOR_DIR`, `RTL_ES_KIRO_DIR`, `RTL_ES_CRAFTANYTHING_DIR`, `RTL_ES_KIMI_DIR`, `RTL_ES_GEMINI_DIR`, `RTL_ES_WORKBUDDY_DIR`, `RTL_ES_CLAUDE_DIR`, `RTL_ES_CODEX_DIR`.
