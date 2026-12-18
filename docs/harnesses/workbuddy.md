# WorkBuddy AI

## Identity

The Windows launcher is `WorkBuddyAI.exe` in `C:\Program Files\WorkBuddyAI`. Installed builds use `versions/<version>/WorkBuddyAI-app.exe` and an Electron archive at `versions/<version>/resources/app.asar`. The archive identifies itself as `@genie/workbuddy-desktop` with `main/index.js` as its entry.

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 5.12.5 | r2 | Local appearance snippet and WorkBuddy profiling setting | Codex (GPT-6) | 2026-12-17 | The panel explicitly saves the profiling preference for the next WorkBuddy boot. |
| 5.12.5 | r1 | Local appearance snippet with a profiling environment variable on the launcher | Codex (GPT-6) | 2026-12-17 | Superseded. The launcher ran on the user's installation without exposing Developer Tools. |
| 5.12.5 | - | Windows launcher and versioned runtime diagnostics | Codex (GPT-6) | 2026-12-17 | Superseded. The runtime enables Electron embedded ASAR integrity validation. |

## How it works today

The panel finds `WorkBuddyAI.exe` and also accepts a path to a versioned runtime. It selects the newest complete version folder for compatibility checks. It verifies the package metadata, the local renderer entry, the CSS classes for the chat and the built-in DevTools entry points. The panel stores the Windows icon in `app/icon-cache/`.

1. Quit WorkBuddy from its Windows tray icon. Closing the window normally sends it to the tray. In the panel, click **Enable Developer Tools**. The panel reads the profile directory name from the installed `cli/product.json` and sets `perfProfiling` in the WorkBuddy settings file. The default for this release is `%USERPROFILE%\.workbuddy-ai\settings.json`.
2. Start the app from **Launch app**. In WorkBuddy confirm that **Help → Developer Tools** is visible. Choose the appearance settings and copy the snippet from the panel.
3. In DevTools choose **Sources → Snippets → New snippet**, paste the code and save it with `Ctrl+S`. Run it with `Ctrl+Enter`.

The snippet applies direction, font and width in the main WorkBuddy window. The renderer targets `.cr-self-bubble` and the older `_userMessageBubble_` class prefix, chat Markdown, the Slate editor, and the conversation titles. The table wrapper preserves horizontal scrolling. The appearance code runs in memory and the profiling preference persists in the WorkBuddy profile. **Disable Developer Tools** turns the setting off for the next launch.

## Legacy and history

The first panel integration provided discovery, a version and compatibility report, the installed icon, and launch. The ASAR integrity check led to the renderer-only integration. Revision 1 set `WORKBUDDY_PERF_PROFILING` on the launcher. That release's Help menu omitted Developer Tools on the user's machine, and its main process log contained no profiling-enabled entry.

## If a new version breaks it

Run `node app/server/server.mjs check --harness workbuddy`. For a moved install, select `WorkBuddyAI.exe` in the panel or set `RTL_ES_WORKBUDDY_DIR` to its folder. A changed release may need new renderer selectors or a new supported way to open DevTools. The compatibility check looks for `main/perf-profiling-state.js`, `main/menu-builder.js`, the renderer entry and stable chat CSS classes inside `app.asar`.

## Known limits and open items

The snippet is saved in DevTools and applies for the current renderer lifetime. Run it again after a full reload or restart. To change the appearance, replace its code with a new copy from the panel. To restore the original appearance immediately, run the restore snippet in the same window. The panel can be closed after copying the code.
