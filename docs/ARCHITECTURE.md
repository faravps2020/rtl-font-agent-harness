# Architecture

## The big picture

```text
Start-RTL-Panel.cmd ──► node app/server/server.mjs ──► opens http://127.0.0.1:<random port>/ in the browser
                                   │
        browser panel (app/panel)  │  JSON API, one-time token per server run
        harness cards → settings → │  /api/harnesses  /api/state  /api/scan  /api/select  /api/save
        live preview               │  /api/install    /api/restore /api/launch /api/close
                                   │  /api/claude-snippet  /api/codex-theme  /api/codex-display  /api/preferences  /api/fonts
                                   ▼
        app/server: discovery.mjs (find installs) · install.mjs (registry + patch/restore) · state.mjs (user data)
                    asar.mjs (read/append ASAR) · msix.mjs (WindowsApps packages) · windows-processes.mjs
                                   │
                                   ▼
        app/harnesses/<id>/*  — per-app inspector ("is this build supported, where do I hook in?") + the hook text
                                   │
                                   ▼  patched app starts normally and, at runtime, runs:
        app/inject/electron-hook.cjs ─► insertCSS(chat.css) + executeJavaScriptInIsolatedWorld(renderer.js)
```

Nothing leaves the computer. The server listens on `127.0.0.1` only, rejects requests whose `Host` is not its own
address, requires a per-run random token (`X-RTL-ES-Token`) plus a matching `Origin` for every POST, and serves a strict
CSP (same-origin scripts, styles, fonts and images). Static files come from a route table built at startup from fixed
folders. The icon endpoint accepts a registered harness id and reads only the icon of the verified selection.

## Delivery kinds (the `kind` field in `app/server/install.mjs`)

| kind | Harnesses | What "Apply" does |
|---|---|---|
| `patch` | Antigravity, DeepSeek, QwenWork, AutoClaw, OpenCode, Cursor, Kiro, Vibe, Accio Work | Backs up the app archive or installed entry file in a SHA-256-named `.bak` and installs the hook and assets. Restore puts the exact original entry back. |
| `plugin` | Hermes Agent | Builds a local Desktop plugin under the user's Hermes home. Remove deletes the managed plugin file. |
| `snippet` | Claude Desktop, WorkBuddy AI | Builds a JavaScript snippet for DevTools under Sources → Snippets. The snippet runs in the current renderer. WorkBuddy also has an explicit panel action to save its built-in profiling preference for the next launch. |
| `native` | Codex Desktop | Rewrites the content font in an exportable Appearance theme. A separate launch applies chat direction and width over a private Chromium pipe during that session. |
| `builtin` | T3 Code | Nothing. The app has fonts, sizes, chat width and themes in its own Settings → Appearance; the panel detects it, launches it and points the user there. |
| `diagnostics` | Kimi Desktop, Gemini Desktop, Craft Anything | Detects path and version and reports appearance compatibility. Kimi and Gemini also have a Chrome web-chat launcher with a profile selector. |

Why different kinds exist: apps differ in whether their ASAR integrity fuse is on, whether files are writable, and whether
there is any official extension point. See [harnesses/](harnesses/README.md) for the facts per app.

## Anatomy of a patch

1. **Discover** the install (`discovery.mjs`): override env var, remembered path, running process, MSIX registration,
   registry, shortcuts, standard folders. Each candidate is verified by `createInstaller(dir, id).status()`.
2. **Inspect** (`app/harnesses/<id>/…-compat.mjs`): confirm the build still has the anchors we hook into and return where
   to insert. If not, return a *reason code* (`hub-origin`, `qwenwork-layout`, …). The panel maps reason codes to text.
3. **Build** (`install.mjs → buildPatch`): the patched entry source (`harness.patch(plan)`) plus flat assets
   `config.cjs, font-catalog.json, electron-hook.cjs, renderer.js, chat.css, fonts/*`
   copied from `app/inject`, the harness stylesheet and `app/fonts`. A patch marker (`patch.json`: app version,
   original SHA-256, revision, harness) is stored next to them. The layout **inside the app is flat** because
   `electron-hook.cjs` resolves `config.cjs`, `renderer.js`, `chat.css` and `fonts/` relative to its own folder.
4. **Write** under a lock file, only if the app is not running, only if the file on disk still equals what was read;
   atomic temp-file + rename. The ASAR integrity fuse is checked for archive replacement. AutoClaw, Cursor and Kiro
   use their installed JavaScript entry files. Kiro's built-in extension renders the chat webviews and uses their existing CSP nonce.
   Vibe and Accio keep Electron ASAR validation enabled and update the embedded archive header hash in the runtime executable. The installer
   verifies the original pair, keeps the executable backup, and records `exeHash` in `patch.json`. Restore verifies both backups.
   Accio resolves its active version from `active.json` and launches through the root executable. [Vibe](harnesses/vibe.md) · [Accio Work](harnesses/accio.md)
5. **Restore**: read the marker, load the matching backup, verify its hash, put it back.

Revision numbers: `patchRevision` in the registry identifies what a patch writes. The panel shows "Update patch" when
the installed marker is older than the registry. Bump it whenever the output of a patch changes.

The **Reapply automatically after updates** option records a verified installation path for a file-patched harness. While the panel server runs, [auto-repair.mjs](../app/server/auto-repair.mjs) checks that the executable and patch target stay stable across two scans. It uses the existing installer and backup checks after the app closes, preserving the panel's saved appearance settings. Unsupported builds keep their existing diagnostic. QwenWork can follow its updater's selected build in the same installation. A successful restore disables automatic reapply for that installation.

The browser tab may be closed while the server is running. Stopping the server pauses checks and starting it again resumes enabled installations. Turning the switch on authorizes later reapply checks. The panel waits for the app to exit and runs each compatible reapply without another confirmation. The installation card displays whether a pending reapply is waiting for the app to exit.

## What runs inside a patched app

`app/inject/electron-hook.cjs` attaches to the trusted window's `webContents` (the app's own origin is validated), and on
`dom-ready`:

- `insertCSS(chat.css)` — the harness stylesheet with `__…TARGETS__` placeholders replaced by the profile's selectors.
- `executeJavaScriptInIsolatedWorld(…renderer.js…)` — `rtlEsApply(settings, fontFaces, …)` sets `--rtl-es-font`,
  `--rtl-es-size`, `--rtl-es-leading`, `--rtl-es-width`, `data-rtl-es-font/-layout/-dir` on `<html>`, registers
  `FontFace`s, and (when direction ≠ original) observes the DOM and tags each target element with
  `data-rtl-es-dir="rtl|ltr"` based on its own text (URLs, paths and code do not vote).
- Settings come from `%LOCALAPPDATA%\RTL Font Agent Harness\<id>-settings.json` (QwenWork) or `rtl-es-settings.json`
  in the app's resources (others) and are watched, so Save in the panel updates open chats within a second.

The panel's live preview reuses the very same `renderer.js` and CSS on a sample conversation, so what you see is what the
patch does.

## Panel front end (`app/panel`)

- `index.html` - static shell: header (brand, connection, **language menu**), home view (harness cards), harness view
  (switcher, themed hero, installation card, settings card, preview). The SVG sprite supplies fallback marks.
- Installed icons come from the MSIX application's `Square44x44Logo` or the Windows executable's icon resource. On startup the panel can serve the last valid icon from the ignored `app/icon-cache/` directory before Windows discovery finishes. The cached PNG and its version key share one atomic record. The key changes when the verified install path, executable metadata or app version changes, and refreshes run in the background. Manual and automatic patching also schedule the same check. [icons.mjs](../app/server/icons.mjs)
- `panel.js` — router (`#/` home, `#/<id>` harness), i18n loader, card status scanner (2 parallel `/api/installation`
  calls), the same install/restore/snippet/theme flows as before, error-message → i18n mapping.
- `panel.css` — neutral page chrome; per-harness themes are CSS variables under `[data-harness="<id>"]`
  (accent, hero gradient, preview-window colours). Cards and the harness page both use them.
- **Page themes (four modes).** The icon button in the header cycles **system → light (day) → dark (night) → reading (warm paper)** on every click; the choice is stored server-side
  (`panel-preferences.json`: `language`, `theme`, via `POST /api/preferences`) and the server writes `lang`, `dir` and `data-theme` onto `<html>` when it serves `index.html`, so there is no flash of the
  wrong theme or direction. In CSS the palette tokens use `light-dark()`: `:root { color-scheme: light dark }` is "system", `html[data-theme=light|dark]` force `color-scheme`, and
  `html[data-theme=reading]` overrides the tokens with a sepia palette. Accent-derived tints are computed on `[data-harness]` elements (body and cards) so each harness keeps its own tint in every mode.
  The live preview window is not themed by the page mode on purpose: it shows what the harness app itself looks like.
- `i18n/` — `languages.json` (registry), `en.json` (default + fallback), `fa.json`. See [TRANSLATING.md](TRANSLATING.md).
  The chosen language is stored server-side (`panel-preferences.json`) because the panel's port changes every run.

## Fonts

- **Source of truth:** `app/fonts/<family>/*.ttf` (OFL licence file next to each family; Tanha and Nahid ship a `LICENSE`) and `app/inject/font-catalog.json`
  (id, label, faces `[path, weight]`, licence path). Add a font = put the TTF + licence in a folder and add it to the catalog; `verify-docs` fails if a catalog
  entry points at a missing file or licence and warns about font files the catalog does not know.
- **In the panel:** the server generates `/fonts.css` (@font-face rules) from the catalog, so the panel and its preview never drift from the files.
- **Inside patched apps and the Claude snippet:** the catalog faces are embedded (base64 for the snippet). TTF is bigger than the old woff2: about +1.4 MB per patched app, and
  the Claude snippet grew from about 162 KB to about 336 KB. Already patched apps keep working with the assets they carry; no patch revision was bumped for this change.
- **On the user's Windows account (first run):** [fonts.mjs](../app/server/fonts.mjs) installs every `.ttf`/`.otf` under `app/fonts` **per user, without administrator rights**
  (Windows 10 1809+): copy to `%LOCALAPPDATA%\Microsoft\Windows\Fonts\RTL-ES-<family>--<file>`, register under
  `HKCU\Software\Microsoft\Windows NT\CurrentVersion\Fonts` as `RTL ES <family> <file> (TrueType)`, `AddFontResource` + a `WM_FONTCHANGE` broadcast. The `RTL-ES-` prefix keeps our files
  recognisable (and never overwrites a font the user installed himself). Apps that were open must be restarted to see the fonts.
- **Fingerprint:** after a successful install the server writes `app/fonts/.installed-fonts.json` (SHA-256 of the whole font set, machine name, Windows user, destination, time).
  The next start installs nothing when the fingerprint matches **and** every installed file still exists; a different machine or user, a changed font set or a missing file re-installs
  automatically. The file is per machine: **do not publish or zip it** (`verify-docs` warns).
- **Control:** it runs in the background right after the server starts; the panel footer shows the state and has a "Reinstall fonts" link (`POST /api/fonts-install`, `GET /api/fonts`).
  CLI: `node app/server/server.mjs fonts status|install|reinstall|uninstall` (uninstall removes only `RTL ES …` registry values and `RTL-ES-*` files, then deletes the fingerprint).
- **IRANYekan:** the eight `app/fonts/iranyekan/*.ttf` files (family `IRANYekanWeb`, weights Thin to ExtraBlack) are proprietary. They are installed with all the other fonts on first run and used **as a system font**: the renderer's stack for the IRANYekan option
  starts with `"IRANYekanWeb"` (older names are fallbacks only) and the Codex theme uses `IRANYekanWeb` too. They are **not** in the catalog, are never embedded in patches and must not be shipped. The server does serve them to the **local panel only** as `@font-face "IRANYekanWeb"` (weights from the file names, generated into `/fonts.css`), so the live preview shows the real font even in a browser that started before the install. There is no import UI for them any more
  (removed 2026-11-28, together with `/api/iranyekan` and `iranyekan.json`). Other apps that were running before the fonts were installed (and any browser, for pages other than the panel) need a restart to see them.

## Data and safety

- User data: `%LOCALAPPDATA%\RTL Font Agent Harness` (`<id>-settings.json`, `<id>-installation.json`, ,
  `panel-preferences.json`). Override with `RTL_ES_STATE_DIR`.
- Commercial IRANYekan fonts are never embedded in patches and must not be published with the project (see Fonts).
- Process control (close / force-end) only targets processes whose full executable path equals the selected install.
