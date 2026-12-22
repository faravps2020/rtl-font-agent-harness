# Gemini Desktop for Windows

## Identity

| Field | Value |
|---|---|
| Registry id | `gemini` |
| Delivery | Read-only desktop diagnostics and a Chrome web-app setup guide |
| Desktop install | `%LOCALAPPDATA%\Google\Gemini\app-1.24.1\Gemini.exe` |
| Package | `gemini`, entry `src/main.js`, version from `GEMINI_BUILD_INFO.txt` |
| Discovery | Standard installation, running app, or `RTL_ES_GEMINI_DIR`. The root folder and its launcher resolve to the latest complete `app-<version>` folder. A specific build directory selects that build. |
| Chat | `https://gemini.google.com/app` |

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 1.29.2 (Windows x64, prod) | - | Separate Windows launch and Chrome web profile controls | Codex (GPT-6) | 2026-12-22 | Web tab and window use the same selected profile. The panel prefers a profile where it detects an enabled RTL AI Studio extension targeting Gemini. |
| 1.29.2 (Windows x64, prod) | - | Desktop diagnostics plus a Chrome chat window using RTL AI Studio | Codex (GPT-6) | 2026-12-22 | Verified the desktop version and its startup debugging restrictions. The panel opens the URL using the selected Chrome profile. |
| 1.24.1 (Windows x64, prod) | - | Desktop diagnostics and Chrome web-app setup | Codex (GPT-6) | 2026-12-04 | Package and version verified. Desktop status is `archive-protected`. |

## How it works today

The panel resolves the install root to a complete version folder and verifies the executable and archive. An explicitly selected build is used for the current session. The saved path points at its root so the next scan can find a fresh version after an update. The version is kept in the build-info file in this release. [gemini.mjs](../../app/harnesses/gemini/gemini.mjs)

Select the Chrome profile where **RTL AI Studio** is enabled, then choose **Open web chat in a Chrome window** in the panel. Choose the font, direction and width in RTL AI Studio. To add a Start menu entry, open [Gemini](https://gemini.google.com/app) in a Chrome tab and select **⋮ → Cast, save, and share → Install page as app**. [Chrome web app guide](https://support.google.com/chrome/answer/9658361)

The adjacent RTL AI Studio project's built manifest matches `gemini.google.com` for text styling and its Gemini width module. That module handles table wrappers and horizontal overflow. The panel links to the same site and shows setup steps in English and Persian.

## Legacy and history

The installed `Gemini.exe` has both ASAR integrity and OnlyLoadAppFromAsar enabled. The production main bundle restricts remote-debugging and extension-loading arguments, and its DevTools menu item is limited to the development channel. The archived HTML covers desktop controls and local utility windows. The main conversation loads the remote Gemini site. [Electron ASAR integrity](https://www.electronjs.org/docs/latest/tutorial/asar-integrity)

## If a new version breaks it

Run `node app/server/server.mjs status --harness gemini` to compare the version and reason. `check --harness gemini` reports why desktop appearance changes are unavailable. If a later desktop build supports custom styling, verify the extension point and update this matrix. If a web layout change affects RTL or tables, update the Gemini selectors in the RTL AI Studio browser extension.

## Known limits and open items

The panel reports and launches the official app separately. The Chrome route covers the web conversation. Desktop features such as the system-wide Mini Chat shortcut are outside the web app. Visual verification of the installed Chrome web app with the user's extension profile is pending.
