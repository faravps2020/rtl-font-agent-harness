# Kiro

## Identity

The Windows executable is `Kiro.exe` and the usual per-user installation is `%LOCALAPPDATA%\Programs\Kiro`. The bundled `kiro.kiro-agent` extension renders the built-in chat and session details webviews.

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 1.4.178 (bundled agent 1.1.939) | r1 | Bundled chat webview template | Codex (GPT-6) | 2026-12-08 | Compatibility and patch generation checked against the installed build, including files with legacy RTL markers. |

## How it works today

The panel verifies the built-in extension manifest, the webview template and both chat stylesheets. It backs up the extension entry and adds RTL, typography, width and tables to verified packaged chat webviews using their existing CSP nonce. The extension host sends panel changes to the chat webview. The panel extracts the icon from `Kiro.exe`.

## Legacy and history

The owner used [Niro RTL for Kiro & Claude Code](https://open-vsx.org/extension/NirLevi/kiro-chat-rtl-support). Both packaged chat styles and renderer assets still held its appended blocks after the extension was removed. The panel uses its own CSS layer to take precedence on managed text while RTL is enabled. This patch owns the bundled extension entry and leaves the previous extension's files and backups intact. The panel's Original setting or Restore button can therefore expose the earlier appearance again.

## If a new version breaks it

Run `node app/server/server.mjs check --harness kiro`. Confirm the template's CSP nonce, both packaged chat directories and the entry script URLs. After an update replaces the entry, apply the current patch again from the panel. Installation and compatibility checking work while signed out.

## Known limits and open items

The patch covers the built-in chat webviews, including text labels inside the webview. Workbench tab labels and third-party extension webviews are outside its scope. Live visual verification in the owner's Kiro session is pending application and access to a conversation.
