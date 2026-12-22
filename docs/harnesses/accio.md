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
| 0.42.1 (Windows) | r1 | Main-window Electron hook and ASAR header checksum update | Codex (GPT-6) | 2026-12-22 | Panel detection and icon, apply, repeat apply and restore passed. The copied Electron runtime rendered sample RTL and LTR text, Vazirmatn and the selected width. |

## How it works today

The launcher stays at the installation root. The panel follows `active.json` to find the current Electron build. It checks the launcher and active executable when looking for running processes. Starting Accio from the panel uses the launcher. The patch and its backups live alongside the active build.

The adapter attaches the shared renderer hook before the main window loads `out/renderer/index.html`. It checks the exact packaged file URL at runtime. Transcript selectors follow `data-message-scroll-root`, `data-message-id` and `message-typography`. Editor selectors use Accio's session input card and Lexical editor. Width settings override the conversation cap and the matching composer cap. Code blocks keep their left-to-right direction and monospace font. [Adapter](../../app/harnesses/accio/accio-compat.mjs) · [Stylesheet](../../app/harnesses/accio/accio-chat.css)

The installer verifies the original ASAR header against the digest in the active executable. It keeps Electron's integrity check enabled and stores the patched header digest in the active `Accio.exe`. The modified executable has a different Windows signature hash. Restore verifies and reinstates the original executable and archive. Open the panel with **Run as administrator** when Accio is installed in `Program Files`. [Electron ASAR integrity](https://www.electronjs.org/docs/latest/tutorial/asar-integrity)

## Legacy and history

r1 introduced Accio Work support.

## If a new version breaks it

Run `node app/server/server.mjs status --harness accio` and `node app/server/server.mjs check --harness accio`. You can select the launcher or active `Accio.exe`, or set `RTL_ES_ACCIO_DIR` to the installation folder. For `accio-view`, check the main-window load and local renderer document. For `accio-layout`, check the transcript and editor markers. For `accio-integrity`, confirm the active executable and archive came from the same installation. Apply the patch from the panel when the updated build passes compatibility checks.

## Known limits and open items

The patch targets the bundled desktop conversation and composer. Live verification in the owner's signed-in chat is pending.
