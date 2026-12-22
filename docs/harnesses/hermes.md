# Hermes Agent for Windows

The panel installs a local Hermes Desktop plugin through the app's supported plugin directory. The signed MSIX, gateway configuration, session store and native appearance settings stay intact.

## Identity

| Field | Value |
|---|---|
| Panel ID | `hermes` |
| Product | Hermes Agent / Hermes Desktop |
| Inspected Windows build | MSIX `2026.8478.2506.0`, Desktop `1.0.8` |
| Microsoft package | `NousResearchInc.HermesAgent_sznbd6dv1j3v4!HermesBundled` |
| Executable | `app\Hermes Agent.exe` in the MSIX |
| Delivery | Local desktop plugin `rtl-es-hermes`, revision 3 |
| Plugin path on this machine | `%LOCALAPPDATA%\hermes\desktop-plugins\rtl-es-hermes\plugin.js` |
| Discovery | MSIX registration and remembered or manual paths. If needed, use a recent package path from Hermes's own startup log, then verify the package manifest and app files. `RTL_ES_HERMES_DIR` overrides the install path. |

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 1.0.8 (MSIX 2026.8478.2506.0) | r3 | Local Desktop plugin, legacy and Portal conversation sizing | Codex (GPT-6) | 2026-12-22 | Overrides Portal's independent conversation and empty-chat composer limits. The prior plugin could apply RTL while the default 60-rem Portal column stayed in effect. |
| 1.0.8 (MSIX 2026.8478.2506.0) | r2 | Official local Desktop plugin loader and optional DevTools snippet | Codex (GPT-6) | 2026-12-22 | The installed build exposes `desktopPluginsRoot` in the renderer SDK. Panel detection, plugin generation, update and removal were verified against this package with a temporary Hermes home. |
| 1.0.5 (MSIX 2026.8388.516.0) | r2 | DevTools snippet and legacy local plugin integration | Codex (GPT-6) | 2026-12-17 | The installed build has a chat-window DevTools shortcut. The panel can generate and restore a snippet. |
| 0.23.5 (MSIX 2026.7946.591.0) | r1 | local Desktop plugin with appearance CSS and shared direction renderer | Codex (GPT-6) | 2026-12-02 | Detected and checked against the real package. Install and remove tested with a temporary Hermes home. Live Hermes GUI still needs verification. |

## How it works today

**Apply chat settings and open** installs the panel's local Desktop plugin and starts Hermes. The same plugin loads on subsequent ordinary starts. The SDK chunk exposes the plugin root and lifecycle methods on 1.0.8. The legacy loader check and DevTools snippet remain available for compatible builds.

When the verified build exposes a chat-window DevTools shortcut, the Hermes card offers copy and restore controls. Open a conversation, press `Ctrl+Shift+I`, and create a snippet under **Sources → Snippets**. The snippet uses the same chat CSS and fonts as the plugin and runs in the current conversation window. It checks for an active copy of the local plugin before applying the appearance. Re-run the saved snippet after a full reload or restart. The plugin installation flow remains available on builds where its compatibility check passes.

- The installer verifies the MSIX manifest and looks for the desktop plugin loader, the conversation and editor slots, and the shared `--composer-width` property in the installed renderer. It builds one ESM file, registers its styles in the renderer and removes them when Hermes unloads the plugin.
- The plugin styles received Markdown, sent text, the composer, lists and tables. It uses the panel's RTL/LTR/Auto setting, preserves the direction of code and formulas, and uses bundled Vazirmatn for the default font. A fixed width caps both the conversation column and docked composer, and fit lets Hermes use the available width.
- The Portal layout reads `--portal-conversation-width` on its chat surface and `--portal-landing-composer-width` for the empty-chat composer. Revision 3 sets both from the panel width. The earlier `--composer-width` rule remains for other desktop layouts.
- Apply writes under the Hermes home for this Windows user. The usual root is `%LOCALAPPDATA%\hermes`. When using a custom `HERMES_HOME`, start the panel with the same environment as Hermes. The native loader keeps reading the user plugin after a package update. If Hermes did not pick up a change, use **Ctrl+K → Reload desktop plugins** or reopen Hermes.
- The panel's **Remove appearance plugin** removes the managed `plugin.js`. Hermes's **Plugins** page can also disable it. The installer reports a conflict if it finds an unmanaged file at the same path.

The panel includes a manual guide to **Appearance → Typography** (Chat Font, Chat Text Size, UI Scale and Terminal Font), **Chat display → Text direction**, and **Window & layout** (File Browser and Floating Composer). Set the font or direction to **App default** in the panel to delegate that setting to Hermes.

Code: [hermes.mjs](../../app/harnesses/hermes/hermes.mjs), [hermes-plugin.js](../../app/harnesses/hermes/hermes-plugin.js), [hermes-chat.css](../../app/harnesses/hermes/hermes-chat.css).

## Legacy and history

- The owner supplied screenshots of Appearance. Native font, size and direction controls were confirmed. The installed renderer used `--composer-width` for both transcript and dock, and this build's settings showed no separate width control.
- The Windows install is a signed MSIX. The project uses the Desktop plugin loader. The earlier workaround based on a gateway skin has profile and theme dependencies. [Desktop plugin SDK](https://hermes-agent.nousresearch.com/docs/developer-guide/desktop-plugin-sdk) · [Width discussion](https://github.com/NousResearch/hermes-agent/issues/134024)

## If a new version breaks it

1. Run `node app/server/server.mjs status --harness hermes` and `node app/server/server.mjs check --harness hermes`.
2. For `hermes-plugin-api`, confirm the current renderer still supports the desktop plugin SDK. For `hermes-layout`, verify the conversation, editor and width hooks, and check the compatibility code.
3. In Hermes, confirm the exact plugin directory and whether the plugin is enabled. Settings saved by the panel remain available for reapply. The plugin stays in the user's profile across MSIX updates.

## Known limits and open items

- Applies to Hermes Desktop's conversation and input. Terminal and Floating Composer layout are managed by Hermes.
- The verified Windows package identity is `NousResearchInc.HermesAgent`. A different Windows distribution identity needs its own discovery and manifest check.
- The generated plugin is meant for this local panel workflow. It styles some of Hermes's own DOM surfaces, so a UI rewrite can require new selectors. The plugin is not a Marketplace submission.
