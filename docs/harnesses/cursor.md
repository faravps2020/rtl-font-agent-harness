# Cursor

## Identity

The Windows executable is `Cursor.exe`. The usual per-user installation is `%LOCALAPPDATA%\Programs\cursor`. The `Cursor` package has an unpacked `resources/app/out/main.js` entry.

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 3.32.24 | r1 | Workbench window hook | Codex (GPT-6) | 2026-12-08 | Compatibility and patch generation checked against the installed build. |

## How it works today

The installer verifies the workbench loader and chat anchors in both the Agents and IDE stylesheets. The main entry hooks the local `vscode-file://vscode-app/` workbench document by its exact installed path. The shared renderer applies panel settings to chat prose, user messages, the composer, and recognized conversation labels. The same width variable drives the transcript and composer. The patch keeps code LTR, wraps table cells and reads panel changes from the settings file. The panel extracts the icon from `Cursor.exe`.

## Legacy and history

r1 is the first integration. The Agents and IDE views share the same workbench loader and use separate UI bundles.

## If a new version breaks it

Run `node app/server/server.mjs check --harness cursor`. Check the new workbench loader and the chat anchors before changing the compatibility guard. After an update replaces the entry, apply the current patch again from the panel.

## Known limits and open items

External URLs, the embedded browser, the code editor and terminal are outside the patch. Live visual verification in the owner's running Cursor app is pending application from the panel.
