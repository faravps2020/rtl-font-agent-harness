# T3 Code (built-in settings)

Delivery kind `builtin`: the panel **does not change anything** in the app. T3 Code already has font, font-size, chat-width and theme
settings of its own, so the panel only detects it, shows its version, launches it, and points the user to the app's
**Settings → Appearance**. Overview: [README.md](README.md). Rules: [../CONTRIBUTING-AGENTS.md](../CONTRIBUTING-AGENTS.md).

## Identity

| Field | Value |
|---|---|
| Product / registry id | T3 Code (open source desktop GUI for coding agents, repository `t3-oss/t3-code` per web search) / `t3code` |
| Delivery kind | `builtin` (state `builtin`, delivery `builtin`); module [t3code.mjs](../../app/harnesses/t3code/t3code.mjs) |
| Executable | `T3 Code (Beta).exe` (245 843 632 B, seen) next to `Uninstall T3 Code (Beta).exe`. The registry names the **Beta** exe |
| Package name, entry | `resources\app.asar` `package.json`: name `t3code`, version `0.1.12`, main `apps/desktop/dist-electron/boot.cjs` (seen). The web UI lives in `resources\server.asar` (package `t3code-server`, 259 MiB) under `apps/server/dist/client/assets` |
| How the install is discovered | Uninstall registry entry "T3 Code (Beta)" (`DisplayIcon` points at the exe), the usual `%LOCALAPPDATA%\Programs\t3code`, remembered path, running process; override `RTL_ES_T3CODE_DIR`. Verified by: the exe exists and `resources\app.asar` has package name `t3code` |
| Fuses / ASAR integrity | In `T3 Code (Beta).exe`, 9-fuse wire `1 0 1 1 0 0 0 1 1`: RunAsNode = 1, NodeOptions env = 1, `--inspect` = 1, EnableEmbeddedAsarIntegrityValidation = 0, OnlyLoadAppFromAsar = 0 (seen). A file patch would be technically possible (per-user install, writable) but is pointless: the app has the options |
| Admin rights | none (nothing is written) |
| `patchRevision` / `testedVersion` | none / `0.1.12` ([install.mjs](../../app/server/install.mjs)) |
| Installed 2026-11-28 (seen) | **0.1.12** at `%LOCALAPPDATA%\Programs\t3code`; `status` state `builtin`; `check` passes. User data folders seen: `%APPDATA%\t3code-v2`, `%USERPROFILE%\.t3` (bin, caches, runtime, tools, userdata, worktrees); updater in `%LOCALAPPDATA%\t3code-updater` |
| Other files (seen) | `resources\wsl-runtime.tar.gz` (186 MB, WSL runtime), `resources\app-update.yml`, `elevate.exe` |

## Version matrix

| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 0.1.12 (Beta) | - | builtin: detection + launch only; the user sets fonts, sizes, chat width and themes in the app's own Settings → Appearance | Claude (Claude Code, Sonnet 5.5) | 2026-11-28 | Added at the owner's request; featured first on the home screen with a "No patch needed" ribbon. Detection and `check` verified on the owner's machine. **Visually confirmed by the owner's screenshots (2026-11-28):** Settings → Appearance layout as below, Interface font = Vazirmatn 16 px, Monospace font = Consolas 13 px, Chat width = Full, and a Persian conversation rendering right-to-left in Vazirmatn |

## How it works today

**In the panel.** The card and page are themed black/white like the app icon (a black rounded square with a white "T3"; the panel draws its own
simplified mark, not the vendor artwork). The page has no settings form and no preview. It shows a callout (what T3 Code offers and four steps),
the detected install, **Launch app**, and **Scan again / Choose executable**. Nothing is saved for this harness.

**What T3 Code offers itself (seen in the client bundle of 0.1.12, chunks `_chat.settings.appearance-*` and `SettingsPanels-*`).**

| Setting | Detail |
|---|---|
| Fonts | Settings keys `fontFamilySans` (UI label: **Interface font**), `fontFamilyCode` and `fontFamilyTerminal` (UI label: **Monospace font**), `fontFamilyComposer` (prompt box, probably under *Advanced*, unverified); values are trimmed and fall back to the default when empty |
| Font sizes | `fontSizeInterface` (slider 12 to 20), `fontSizePrompt`, `fontSizeCode` (10 to 18), `fontSizeTerminal`; live previews for prompt and terminal fonts |
| Chat width | `chatWidth`: `comfortable` (default), `wide`, `full`. Help text: "Set how wide messages and the composer can grow on large screens." Also `htmlPreviewWidth`: chat / wide / full |
| Themes and look | system / light / dark appearance, importable custom themes, contrast, glass opacity, diff colours |

**What the running app shows (owner's screenshots, 2026-11-28).** Settings → Appearance has: *Color scheme* (System / Light / Dark), *Themes* (T3 Code, T3 Chat, Grove, Ocean, Ember, Iris; Create theme, Add theme),
*Interface* (Contrast, Glass opacity, **Chat width**, HTML preview width, Thread details, Effort display, Render math, Advanced) and *Typography* (**Interface font** + size, **Monospace font** + size, Word wrap, Advanced).
The font controls are drop-downs fed by the Windows font list (this is why the panel installs its fonts for the user).

**Direction.** No explicit "text direction" setting exists. None is needed in practice: in the owner's screenshot Persian messages and the multi-line user bubble render right-to-left and right-aligned, while English UI text stays left-to-right.
The markdown renderer chunk (`ChatMarkdown-*`) sets `dir` on rendered blocks (`dir="auto"` or a computed value, `ltr` on code) in 16 places (seen in the bundle), which matches that behaviour.
The composer placeholder (English) is left-aligned as expected; typing Persian in the composer was not shown.

**Fonts must be installed in Windows.** The bundled web fonts are not visible to T3 Code, but its font drop-downs list Windows fonts. Since 2026-11-28 the panel installs all bundled TTFs for the user on first run
([ARCHITECTURE → Fonts](../ARCHITECTURE.md#fonts)), so Vazirmatn and the others are in the list; T3 Code must be restarted if it was open at that moment.

## Legacy and history

- New on 2026-11-28; nothing older exists for this app. No Stylus / userscript / patch approach was ever built for it
  (see [LEGACY-APPROACHES](../LEGACY-APPROACHES.md) for the other apps).
- The owner's view, recorded as a positioning note and **not** verified by us: T3 Code is the app that lets you set all of these options in its own settings
  without any workaround. What we did verify is the narrower statement used in the panel: among the eight harnesses in this panel it is the only one that has fonts,
  sizes, chat width and themes all built in (Codex has a content font, UI font size and themes but no width setting; the others need a patch or a snippet).
  We did not survey the wider market, so the panel does not claim "the only one on the market".
- Web search (2026-11-28) describes T3 Code as an open-source desktop GUI that starts agent tools such as Codex and Claude Code and unifies their event streams; the sources disagree about the exact provider list
  (Cursor, OpenCode and others are mentioned as supported or planned), so the panel only says "for example Codex and Claude Code".

## If a new version breaks it

1. `node app/server/server.mjs status --harness t3code` and `check --harness t3code`. Errors: "Unrecognized T3 Code archive." (the package name in `resources\app.asar` is no longer `t3code`
   or the version pattern changed) or state `missing` (the exe name changed).
2. **Channel names.** The registry names `T3 Code (Beta).exe`. If a stable or nightly channel ships under another exe name, add it (and the Uninstall `DisplayName` is matched by the exe base name in
   [discovery.mjs](../../app/server/discovery.mjs)), or support several names, then update `testedVersion`.
3. If T3 Code renames Settings → Appearance or its controls, update the `builtin.*` strings in [en.json](../../app/panel/i18n/en.json) and [fa.json](../../app/panel/i18n/fa.json).
4. If T3 Code adds a text-direction option, mention it in `builtin.f*`/`builtin.step*` and in this page.
5. Add a matrix row and an entry in [../AGENT-LOG.md](../AGENT-LOG.md).

## Known limits and open items

- Seen by the owner's screenshots: the settings layout and a Persian conversation in a wide window with Chat width = Full. **Not checked:** a narrow window, tables, code blocks inside Persian text, typing Persian in the composer.
- Earlier names in this page ("prompt font", terminal font) came from the client bundle; the running app shows **Interface font** and **Monospace font** (code, diffs, file previews and the terminal) in the Typography section, and may keep more under *Advanced*.
- No direction control exists; behaviour for mixed Persian/English paragraphs is whatever the app's renderer does.
- Only the Beta exe name is registered; the panel cannot find a future renamed build until the registry is updated or the user picks the executable by hand.
- The app is a beta (0.1.x) and changes quickly; labels and options may move.
