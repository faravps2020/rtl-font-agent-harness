# Accio Work

## Identity

| Field | Value |
|---|---|
| Harness id | `accio` |
| Windows launcher | `Accio.exe`, usually under `%ProgramFiles%\Accio` |
| Active runtime | `active.json` selects `versions/<version>/Accio.exe` and its `resources/app.asar` |
| Package and entry | `@phoenix/desktop`, `out/main/index.js` |
| Delivery | ASAR patch and executable header checksum update with verified backups |
| Tested version | `0.42.1` |

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 0.42.1 (Windows) | r2 | Override the inline transcript and composer widths | Codex (GPT-6) | 2026-12-22 | Reproduced the 800 px cap with r1. Verified fill, resize, custom width and original mode in the copied Electron runtime. |
| 0.42.1 (Windows) | r1 | Main-window Electron hook and ASAR header checksum update | Codex (GPT-6) | 2026-12-22 | Panel detection, apply and restore passed. Typography worked in the sample. The owner's chat stayed capped in fill mode. Superseded by r2. |

## How it works today

The launcher stays at the installation root. The panel follows `active.json` to find the current Electron build. It checks the launcher and active executable when looking for running processes. Starting Accio from the panel uses the launcher. The patch and its backups live alongside the active build.

The adapter attaches the shared renderer hook before the main window loads `out/renderer/index.html`. It checks the exact packaged file URL at runtime. Transcript selectors follow `data-message-scroll-root`, `data-message-id` and `message-typography`. Editor selectors use Accio's session input card and Lexical editor. The stylesheet overrides the transcript width written by Accio's resize observer, the session composer frame's inline width, and the inner cap on the editor and long message bubbles. Fill uses the available width inside the chat pane. A custom width still shrinks inside a narrow pane. Code blocks keep their left-to-right direction and monospace font. [Adapter](../../app/harnesses/accio/accio-compat.mjs) · [Stylesheet](../../app/harnesses/accio/accio-chat.css)

The installer verifies the original ASAR header against the digest in the active executable. It keeps Electron's integrity check enabled and stores the patched header digest in the active `Accio.exe`. The modified executable has a different Windows signature hash. Restore verifies and reinstates the original executable and archive. Open the panel with **Run as administrator** when Accio is installed in `Program Files`. [Electron ASAR integrity](https://www.electronjs.org/docs/latest/tutorial/asar-integrity)

## Legacy and history

r1 changed the transcript's `max-width`. Accio still wrote an inline `width` of up to 800 px as the window resized. The composer had its own inline width and a nested cap.

## If a new version breaks it

Run `node app/server/server.mjs status --harness accio` and `node app/server/server.mjs check --harness accio`. You can select the launcher or active `Accio.exe`, or set `RTL_ES_ACCIO_DIR` to the installation folder. For `accio-view`, check the main-window load and local renderer document. For `accio-layout`, check the transcript and editor markers. For `accio-integrity`, confirm the active executable and archive came from the same installation. Apply the patch from the panel when the updated build passes compatibility checks.

## Known limits and open items

The patch targets the bundled desktop conversation and composer. Live verification in the owner's signed-in chat is pending.
