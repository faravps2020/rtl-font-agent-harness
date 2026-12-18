# OpenCode Desktop

## Identity

| Field | Value |
|---|---|
| Harness id | `opencode` |
| Windows install | `%LOCALAPPDATA%\Programs\ai.opencode.desktop\OpenCode.exe` |
| Package and entry | `@opencode/desktop`, `out/main/index.js` (ES module) |
| Delivery | ASAR patch with verified original backup and restore |
| Discovery | Standard Windows location, executable picker, or `RTL_ES_OPENCODE_DIR` |
| Patch revision | r1 |

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 2.4.5 (Windows) | r1 | Electron hook and local conversation CSS | Codex (GPT-6) | 2026-12-07 | Installed package identified. Apply, repeat apply and exact restore passed on a temporary copy. |

## How it works today

The inspector reads the main entry, validates the packaged `oc://renderer/index.html` entry and finds the conversation, composer, Markdown table and width markers across renderer assets. Bundle names can change across builds. [Adapter](../../app/harnesses/opencode/opencode-compat.mjs)

The existing Electron hook applies the panel settings to the local renderer and its expected history paths. It accepts `oc://renderer` with the allowlisted app routes and confines styling to the chat, composer, session titles and question fields. The stylesheet reuses `--container-session`, the shared width of the transcript and composer. Tables retain their horizontal overflow wrapper. Code and terminal typography remain the app's own. [Stylesheet](../../app/harnesses/opencode/opencode-chat.css)

## Legacy and history

OpenCode 2.4.5 already renders some Persian text with automatic direction. The panel integration adds the shared font presets, explicit direction choices, and responsive width. Inspection of the Windows executable confirmed embedded ASAR integrity validation is disabled for this build. The patch uses the project's existing backup and rollback pipeline.

## If a new version breaks it

Run `node app/server/server.mjs status --harness opencode` and `node app/server/server.mjs check --harness opencode`. Inspect the renderer route and DOM markers if either check reports a compatibility reason. When the update replaces the archive, reload the panel and apply the patch again to reuse saved settings.

## Known limits and open items

The detector and patch target the Windows Electron build identified above. The local renderer in the user's live OpenCode window awaits visual verification after panel apply.
