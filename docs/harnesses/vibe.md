# Vibe (Mistral Vibe Desktop)

## Identity

| Field | Value |
|---|---|
| Harness id | `vibe` |
| Windows install | `%LOCALAPPDATA%\Programs\le-chat-desktop\Vibe.exe` |
| Package and entry | `le-chat-desktop`, `out/main/index.js` (CommonJS; `require("./desktop-main.js")`) |
| Renderer | `out/renderer/spa.html` (`<div id="root">`), custom protocol `lechat://app/<surface>` |
| Delivery | ASAR patch and embedded header checksum update in `Vibe.exe`, with verified backups |
| Discovery | Standard Windows location (`le-chat-desktop`), executable picker, or `RTL_ES_VIBE_DIR` |
| Patch revision | r2 |
| Tested version | `1.13.0` |

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 1.13.0 (Windows) | r2 | Electron hook on the bundled view and executable header checksum update | Codex (GPT-6) | 2026-12-19 | Owner tested the patch in Vibe and confirmed it works. Panel detection, `check`, repeat apply, r1 migration and byte-for-byte restore also passed. |
| 1.12.0 (Windows) | r1 | Electron hook + fuse-aware asar patch + local chat CSS | WorkBuddy AI (fast) | 2026-12-19 | `check --harness vibe` passes against the installed build. Install, status, repeat install and byte-for-byte restore (including the executable) passed on a temporary copy. Not yet verified visually in the running app. Superseded by r2. |

## How it works today

`Vibe.exe` ships with Electron's `EnableEmbeddedAsarIntegrityValidation` fuse enabled. The installer checks the executable's embedded SHA-256 against the original `app.asar` header. It keeps the fuse enabled and replaces the embedded digest with the hash of the patched archive header. Windows sees a modified executable with a different signature hash. The panel keeps `Vibe.exe.rtl-es-<sha256>.bak`, records `exeHash` in `patch.json`, and verifies both backups before restoring. [Electron ASAR integrity](https://www.electronjs.org/docs/latest/tutorial/asar-integrity)

The inspector requires the main entry to `require("./desktop-main.js")`, the `lechat://app` origin with `registerSchemesAsPrivileged` / `FILE_PROTOCOL_SCHEME = "lechat"`, the renderer root element, and the message layout markers (`data-message-author-role`, `data-message-part-type`, `group/user-message`, `rich-text-editor`, and the `max-w-[50.625rem]` chat column) across `out/renderer/assets/*`. Bundled asset names include content hashes and can change between builds, so the marker scan is what the inspector relies on.

The 1.13.0 entry loads `desktop-main.js` asynchronously and omits the old `desktopMain` variable. The patch listens for new web contents, including those inside `WebContentsView`. The shared hook checks `lechat://app` before applying CSS or running the renderer helper. Vibe's bundled Code, Chat, Work and Bots routes use that origin. [Adapter](../../app/harnesses/vibe/vibe-compat.mjs) · [Stylesheet](../../app/harnesses/vibe/vibe-chat.css)

The stylesheet is unlayered so it wins over the app's Tailwind `@layer utilities`: `--rtl-es-width` is mapped onto the `max-w-[50.625rem]` column, `--rtl-es-font` onto the message text, markdown blocks, user bubble text, rich-text renderer and composer, and code/pre keeps a monospace stack and LTR direction. Direction is applied through `[data-rtl-es-dir]` on the same targets.

## Legacy and history

r1 set the ASAR validation fuse to disabled and left Electron's embedded archive hash as shipped. Its hook listened only for `window` web contents. r2 recognizes an r1 executable by comparing it with the verified backup and accepts it for update or restore.

## If a new version breaks it

Run `node app/server/server.mjs status --harness vibe` and `node app/server/server.mjs check --harness vibe`. For `vibe-view` or `vibe-layout`, recheck the renderer entry and markers against the installed build. For `vibe-fuses`, confirm that the executable and archive are from the same Vibe install. The adapter expects Electron's Windows ASAR integrity record and a matching header hash. When Vibe replaces both files with a compatible build, apply the patch again from the panel.

## Known limits and open items

The stylesheet targets chat text, editors and conversation width. When an incompatible update changes the executable or archive format, the panel reports the incompatibility before applying the patch.
