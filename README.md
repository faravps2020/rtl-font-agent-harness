# RTL Font Agent Harness

**English** · [فارسی](README.fa.md)

[![Platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D4?logo=windows11&logoColor=white)](#requirements)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)](#requirements)
[![npm dependencies](https://img.shields.io/badge/npm%20dependencies-none-success)](#requirements)
[![Local only](https://img.shields.io/badge/network-local--only-blueviolet)](#privacy-and-safety)
[![Agent harnesses](https://img.shields.io/badge/agent%20harnesses-17-orange)](#supported-apps)

**Right-to-left text, Persian fonts and a comfortable chat width for the desktop AI agent apps you already use.**

RTL Font Agent Harness is a local Windows control panel that teaches desktop AI coding and chat apps — Claude Desktop, Codex, Antigravity, DeepSeek Harness, Cursor, Kiro, OpenCode, Vibe, Hermes Agent, WorkBuddy AI, QwenWork, AutoClaw and more — to handle **Persian / RTL conversations** properly: automatic right-to-left direction, 15 open-licensed Persian fonts (Vazirmatn by default) and a responsive chat width, saved separately for each app.

<p>
  <a href="docs/harnesses/claude-desktop.md" title="Claude Desktop"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/claude-color.png" width="36" height="36" alt="Claude Desktop"></a>
  <a href="docs/harnesses/codex.md" title="Codex Desktop"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/codex-color.png" width="36" height="36" alt="Codex Desktop"></a>
  <a href="docs/harnesses/gemini.md" title="Gemini Desktop"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/gemini-color.png" width="36" height="36" alt="Gemini Desktop"></a>
  <a href="docs/harnesses/cursor.md" title="Cursor"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/dark/cursor.png"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/cursor.png" width="36" height="36" alt="Cursor"></picture></a>
  <a href="docs/harnesses/deepseek.md" title="DeepSeek Harness"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/deepseek-color.png" width="36" height="36" alt="DeepSeek Harness"></a>
  <a href="docs/harnesses/antigravity.md" title="Antigravity"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/antigravity-color.png" width="36" height="36" alt="Antigravity"></a>
  <a href="docs/harnesses/opencode.md" title="OpenCode Desktop"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/dark/opencode.png"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/opencode.png" width="36" height="36" alt="OpenCode Desktop"></picture></a>
  <a href="docs/harnesses/kimi.md" title="Kimi Desktop"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/kimi-color.png" width="36" height="36" alt="Kimi Desktop"></a>
  <a href="docs/harnesses/qwenwork.md" title="QwenWork"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/qwen-color.png" width="36" height="36" alt="QwenWork"></a>
  <a href="docs/harnesses/kiro.md" title="Kiro"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/kiro-color.png" width="36" height="36" alt="Kiro"></a>
  <a href="docs/harnesses/vibe.md" title="Mistral Vibe Desktop"><img src="https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/b9/f3/4d/b9f34d61-235e-d689-c6e6-a3364be326d6/chat-0-0-1x_U007epad-0-1-85-220.png/100x100bb.jpg" width="36" height="36" alt="Mistral Vibe Desktop"></a>
  <a href="docs/harnesses/hermes.md" title="Hermes Agent"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/dark/hermesagent.png"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/hermesagent.png" width="36" height="36" alt="Hermes Agent"></picture></a>
  <a href="docs/harnesses/t3code.md" title="T3 Code"><img src="https://t3.codes/apple-touch-icon.png" width="36" height="36" alt="T3 Code"></a>
  <a href="docs/harnesses/workbuddy.md" title="WorkBuddy AI"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/workbuddy-color.png" width="36" height="36" alt="WorkBuddy AI"></a>
  <a href="docs/harnesses/accio.md" title="Accio Work"><img src="https://s.alicdn.com/@img/imgextra/i4/O1CN01L3EOoU1IfPQXGpYhJ_!!6000000000920-55-tps-24-24.svg_300x300.jpg" width="36" height="36" alt="Accio Work"></a>
  <a href="docs/harnesses/autoclaw.md" title="AutoClaw"><img src="https://autoclaw.z.ai/apple-touch-icon.png" width="36" height="36" alt="AutoClaw"></a>
  <a href="docs/harnesses/craftanything.md" title="Craft Anything"><img src="https://craft-anything.com/assets/favicon.svg" width="36" height="36" alt="Craft Anything"></a>
</p>

**More harnesses coming soon.**

Contact the project maintainer on Telegram at [@FaraVPs](https://t.me/FaraVPs).

<img src="docs/screenshots/panel-home.jpg" width="760" alt="RTL Font Agent Harness panel — home screen with harness cards">

## Why this exists

Most AI desktop apps are built for English. Paste a Persian question and you get left-aligned text, a Latin font that mangles Persian letters, and a chat column that stays cramped or stretched. This panel fixes all three from one place, without editing the app's source code by hand, and keeps a verified backup so you can always go back.

## Highlights

- **Automatic text direction** — every message, paragraph, list, table, title and composer is tagged RTL or LTR from its own text. English sentences, URLs, Windows paths and code blocks keep their natural left-to-right direction.
- **15 Persian fonts included** — Vazirmatn (the default), Shabnam, Sahel, Samim, Parastoo, Tanha, Nahid, Gandom, Mikhak, Nika, Arad, Estedad, Behdad, Ganjnameh and Shahab, all under the SIL Open Font License. They are installed for your Windows account on first run, without administrator rights. You can also pick any font already installed in Windows.
- **Chat width that fits** — fill the window or set a custom maximum width; the column still shrinks gracefully in a narrow window. Font size and line spacing sliders are included, with a live preview that uses the very same renderer and stylesheet that get injected.
- **Safe by design** — the original app file is backed up with its SHA-256 before anything changes. **Restore original** verifies the hash and puts the exact bytes back. A build the panel does not recognise is reported as unsupported instead of being touched.
- **Reapply after updates** — opt in per app and the panel re-applies your saved appearance once a compatible update is installed and the app has closed.
- **Local only** — a small server on `127.0.0.1` with a per-run token and a strict Content-Security-Policy. No accounts, no telemetry, no remote fonts or scripts. Settings live in `%LOCALAPPDATA%\RTL Font Agent Harness`.
- **Bilingual panel** — English and فارسی interface, four page themes (system, light, dark and a warm reading-paper mode), right-to-left layout for Persian.

## Supported apps

| App | What the panel does | Verified against |
|---|---|---|
| **T3 Code** | Detects and launches the app and points you to its built-in **Settings → Appearance** (fonts, sizes, chat width, themes). Nothing is patched. | 0.1.12 (Beta) |
| **Hermes Agent** | The local plugin adds RTL, Persian fonts and **Fill window** for the conversation and composer, including the new-chat screen. Hermes loads it on regular starts. | Desktop 1.0.8 · MSIX 2026.8478.2506.0 · plugin r3 |
| **Antigravity** | Patches the app's chat Hub for RTL direction and Persian font. Conversation width (Narrow, Default, Wide, Fill) is now built into Antigravity, so the patch leaves it untouched. | 2.43.1 · patch r5 |
| **DeepSeek Harness** | Patches the chat view: direction, font and a fill-the-window width. | 0.3.0-rc.2 · patch r5 |
| **QwenWork** | Patches chats, sessions, titles and the sidebar. Needs **Run as administrator** when the app lives in Program Files. | 2.1.0 · patch r7 |
| **AutoClaw** | Patches Tasks: chat titles, tables, messages and the composer. | 2.6.1 · patch r3 |
| **OpenCode Desktop** | Patches conversation width, text direction and fonts for messages, titles, questions and the composer. | 2.4.5 · patch r1 |
| **Cursor** | Patches the Agent view and IDE chat: text direction, font and conversation width. | 3.32.24 · patch r1 |
| **Kiro** | Patches Kiro's built-in chat webviews (so the separate Niro RTL extension is no longer needed). | 1.4.178 · patch r1 |
| **Vibe** | Sets text direction, Persian font and chat width in Mistral Vibe Desktop. The panel backs up the executable and archive, then updates the executable's embedded ASAR checksum. | 1.13.0 · patch r2 |
| **Accio Work** | Sets text direction, Persian font and width in the desktop conversation and composer. Apply with administrator rights for a Program Files install. | 0.42.1 · patch r2 |
| **WorkBuddy AI** | Generates a DevTools snippet for direction, font and chat width, and can enable WorkBuddy's built-in Developer Tools. | 5.12.5 · snippet r2 |
| **Claude Desktop** | Generates one DevTools snippet that styles **Chat, Cowork and Code** alike. | 18.35363.2.0 · snippet r4 |
| **Codex Desktop** | **Open with chat settings** applies RTL to existing and new messages and adjusts the width of the conversation and composer for that session. The panel rechecks compatibility after Store updates. Import an Appearance theme to change the content font. | 26.1215.9514.0 |
| **Kimi Desktop** | Launches the Windows app and offers a separate web chat in a Chrome window or tab. RTL AI Studio adds text direction and fonts to the web chat. | 3.2.31 |
| **Gemini Desktop** | Launches the Windows app and offers a separate web chat in a Chrome window or tab. RTL AI Studio adds text direction, fonts and adjustable width to the web chat. | 1.29.2 |
| **Craft Anything** | Detects, verifies and launches the app; its native UI cannot be patched. | 0.6.1 |

Versions above are the builds the compatibility checks were verified against. Newer builds are checked again at apply time: if an update moved the anchors the panel hooks into, it reports the build as unsupported instead of writing anything.

<img src="docs/screenshots/harness-antigravity.jpg" width="760" alt="Antigravity page: installation card, live preview of a Persian RTL conversation and chat appearance controls">

## Quick start

1. Install [Node.js 20 or later](https://nodejs.org) — the project has no npm dependencies.
2. Get the project: `git clone https://github.com/faravps2020/rtl-font-agent-harness.git`, or use **Code → Download ZIP** and extract it.
3. Double-click **`Start-RTL-Panel.cmd`** in the project folder. Your browser opens the panel, and the first run installs the bundled fonts for your Windows account.
4. Pick the app card you want to improve and check the detected version and path. If detection misses, choose the executable or type the path by hand.
5. Close the app, click **Apply settings** (it reads **Update patch** when a newer revision is available), then reopen the app from the panel or your usual shortcut.

- For **Codex Desktop**, quit the app from the system tray and choose **Open with chat settings**. To reuse saved settings outside the panel, run the standalone launcher and leave its console open during the session. For launch errors, open **Latest launch report** on the Codex card. [Standalone Codex launcher](app/harnesses/codex/Open%20Codex%20with%20chat%20settings.cmd)
- For **Hermes Agent**, choose **Apply chat settings and open** to install or update the local plugin. Hermes loads it the next time you open the app.
- For **Gemini and Kimi**, choose the Chrome profile where RTL AI Studio is enabled, then open the web chat from the panel.

> Do not open `app/panel/index.html` directly. Only the page opened by `Start-RTL-Panel.cmd` can detect installations and change files.

### Requirements

- Windows 10 or 11
- Node.js 20 or later (nothing to `npm install`)
- Administrator rights only for apps installed under `Program Files` (for example QwenWork)

## How it works

```text
Start-RTL-Panel.cmd ──► node app/server/server.mjs ──► http://127.0.0.1:<port>/ in your browser
                                     │
   browser panel (app/panel)         │  JSON API with a per-run token
   cards → settings → live preview   │  /api/harnesses  /api/state  /api/scan  /api/select
                                     │  /api/save  /api/install  /api/restore  /api/launch  /api/fonts
                                     ▼
   app/server/  discovery.mjs · install.mjs · asar.mjs · msix.mjs · fonts.mjs · state.mjs
                                     │
                                     ▼
   app/harnesses/<id>/  — per-app inspector (is this build supported, where do I hook in?) + hook text
                                     │
                                     ▼  patched app starts normally and runs at runtime:
   app/inject/electron-hook.cjs ─► insertCSS(chat.css) + renderer.js (direction, font, width)
```

Each app gets one of six delivery kinds:

| Kind | What Apply does | Apps |
|---|---|---|
| `patch` | Backs up the app archive or entry file in a SHA-256-named `.bak`, then installs the hook and assets. Restore puts the exact original back. | Antigravity, DeepSeek Harness, QwenWork, AutoClaw, OpenCode, Cursor, Kiro, Vibe, Accio Work |
| `plugin` | Builds a local desktop plugin under your Hermes home folder. | Hermes Agent |
| `snippet` | Builds a JavaScript snippet you paste into DevTools → **Sources → Snippets**. | Claude Desktop, WorkBuddy AI |
| `native` | Exports a content font theme and offers a session launch for chat direction and width. | Codex Desktop |
| `builtin` | Nothing to patch — the app already has these settings; the panel detects, launches and guides. | T3 Code |
| `diagnostics` | Detects the install, verifies the version and reports what is possible. | Kimi Desktop, Gemini Desktop, Craft Anything |

Inside a patched app, `electron-hook.cjs` attaches to the app's trusted window and, on `dom-ready`, injects the stylesheet and the shared `renderer.js`. The renderer sets font, size, line-height and width CSS variables on `<html>`, registers the bundled fonts, and tags each target element with `data-rtl-es-dir="rtl|ltr"` based on its own text (URLs, paths and code do not vote). Settings are watched, so **Save** in the panel updates open chats within a second.

## Privacy and safety

- **Nothing leaves your computer.** The server listens on `127.0.0.1` only, rejects requests whose `Host` is not its own address, requires a per-run random token plus a matching `Origin` for every POST, and serves a strict Content-Security-Policy.
- **No accounts, no analytics, no telemetry.** Fonts, scripts and styles are served from the project folder — no CDN, no Google Fonts.
- **Verified backups.** Applying records the app version, the original SHA-256 and the revision next to the hook. Restoring checks the hash before putting the original file back.
- **Careful process control.** Close / force-end only targets processes whose full executable path matches the selected installation.
- **Your data stays yours.** Panel state is written to `%LOCALAPPDATA%\RTL Font Agent Harness` (override with `RTL_ES_STATE_DIR`).

## Fonts and licences

All bundled fonts are licensed under the **SIL Open Font License 1.1**; the licence file sits next to each family in `app/fonts/<family>/`.

- **Included:** Vazirmatn, Shabnam, Sahel, Samim, Parastoo, Tanha, Nahid, Gandom, Mikhak, Nika, Arad, Estedad, Behdad, Ganjnameh, Shahab.
- **Not included:** IRANYekan is a commercial font and is not part of this repository. If you own a licensed copy, place its `.ttf` files in `app/fonts/iranyekan/`; the panel installs them as a system font (`IRANYekanWeb`) and never embeds them in patches.
- **Remove the bundled fonts** at any time with `node app\server\server.mjs fonts uninstall` (only files and registry values created by this project are removed).

## Command line

```powershell
node app\server\server.mjs status  --harness qwenwork     # detect the install and read state (read-only)
node app\server\server.mjs check   --harness qwenwork     # build and validate the patch in memory (read-only)
node app\server\server.mjs install --harness deepseek --path "C:\Path\To\DeepSeek Harness"
node app\server\server.mjs restore --harness antigravity
node app\server\server.mjs fonts [status|install|reinstall|uninstall]
```

Environment variables: `RTL_ES_STATE_DIR` (user data folder), `RTL_ES_PORT` (fixed panel port), `RTL_ES_NO_BROWSER=1` (do not open the browser), and per-app install overrides such as `RTL_ES_INSTALL_DIR`, `RTL_ES_DEEPSEEK_DIR`, `RTL_ES_QWENWORK_DIR`, `RTL_ES_AUTOCLAW_DIR`, `RTL_ES_OPENCODE_DIR`, `RTL_ES_CURSOR_DIR`, `RTL_ES_KIRO_DIR`, `RTL_ES_KIMI_DIR`, `RTL_ES_GEMINI_DIR`, `RTL_ES_WORKBUDDY_DIR`, `RTL_ES_CLAUDE_DIR`, `RTL_ES_CODEX_DIR`, `RTL_ES_CRAFTANYTHING_DIR`.

## Documentation

| Document | What it gives you |
|---|---|
| [docs/README.md](docs/README.md) | Documentation index and folder map |
| [docs/README.fa.md](docs/README.fa.md) | راهنمای کامل کاربر (فارسی) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the panel, installer, patches and injected code fit together |
| [docs/harnesses/](docs/harnesses/README.md) | One page per app: identity, version matrix, how RTL / font / width work today, what to do when a new version breaks it |
| [docs/CONTRIBUTING-AGENTS.md](docs/CONTRIBUTING-AGENTS.md) | Rules for contributors and AI agents working on the project |
| [docs/TRANSLATING.md](docs/TRANSLATING.md) | How to add a language to the panel |
| [docs/LEGACY-APPROACHES.md](docs/LEGACY-APPROACHES.md) | Older techniques (Stylus, userscripts, ASAR patchers, plugins) kept for reference |
| [docs/AGENT-LOG.md](docs/AGENT-LOG.md) | Chronological log of changes and what was verified |

## Contributing

Issues and pull requests are welcome. If you add a language, a harness page or a fix, follow [docs/CONTRIBUTING-AGENTS.md](docs/CONTRIBUTING-AGENTS.md) and run:

```powershell
node app\tools\verify-docs.mjs
node app\server\server.mjs check --harness <id>
```

## Licence

No open-source licence has been declared for the application code in this repository yet. The bundled fonts are licensed under the SIL Open Font License 1.1 (see `app/fonts/<family>/`).

## Disclaimer

This is an independent project. It is not affiliated with, endorsed by or sponsored by the vendors of the applications it supports. All product names and trademarks belong to their respective owners. Modifying an application is done at your own risk — the panel always keeps a verified backup and a one-click restore, but an app update can replace a patch at any time.
