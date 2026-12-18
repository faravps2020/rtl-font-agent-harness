# Craft Anything

## Identity

Craft Anything coordinates a project workflow and delegates coding work to a backend agent such as Codex. The Windows installer normally puts the desktop launcher `craft-anything.exe` and the companion `craft-anything-cli.exe` in `C:\Program Files\Craft Anything`. The panel verifies the desktop launcher. Project directories are configured in Craft Anything and live separately from the executables. Upstream documentation covers the agent backends and project layout. [Upstream repository](https://github.com/storytold/craft-anything)

Observed per-user folders on this PC are `%APPDATA%\craft-anything` for app configuration and engines, and `%APPDATA%\ai.storyteller.craft-anything` for desktop data. The panel does not need to read their contents for discovery.

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 0.6.1 | - | Windows executable diagnostics | Codex (GPT-6) | 2026-12-08 | Desktop product and version verified on the installed executable. |

## How it works today

The panel uses the standard Windows discovery and path selector, then verifies the executable's product name, original filename and version from its Windows version resource. It can display the installed icon and launch the same executable. The diagnostic card explains the appearance limit. The app draws its desktop UI with Rust and egui. [Desktop entry](https://github.com/storytold/craft-anything/blob/main/apps/craft-anything/src/main.rs)

## Legacy and history

This is the first panel entry. The two-file layout is expected for this installation. A native UI change could be built in the upstream Rust source if a future project needs RTL text layout and chat typography.

## If a new version breaks it

Run `node app/server/server.mjs status --harness craftanything` and `node app/server/server.mjs check --harness craftanything`. If it was installed elsewhere, select the desktop executable or set `RTL_ES_CRAFTANYTHING_DIR` to its folder. Review the product name and original filename if a release changes its packaging.

## Known limits and open items

The panel has no RTL, font or width controls for the native chat. The launcher action was left unexecuted during verification to preserve the active build. Settings, project folders and the agent backend stay under Craft Anything's own control.
