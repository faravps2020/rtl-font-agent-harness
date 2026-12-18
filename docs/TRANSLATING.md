# Adding a language to the panel

The panel's text lives in plain JSON files. English is the default and the fallback: any key a language does not
define is shown in English, so a partial translation is fine.

1. Copy `app/panel/i18n/en.json` to `app/panel/i18n/<code>.json` (for example `ar.json`, `tr.json`, `zh.json`).
2. Translate the **values**. Keep the keys, the `{name}`-style placeholders and the formatting marks:
   - `**bold**` becomes bold text and `` `Ctrl+S` `` becomes a keyboard key. They are only used in the step-by-step guides.
   - Do not translate product names (Claude, Codex, DevTools, Snippets, menu paths such as `Help → Troubleshooting`).
3. Register the language in `app/panel/i18n/languages.json`:
   ```json
   { "code": "ar", "name": "Arabic", "native": "العربية", "dir": "rtl" }
   ```
   `dir` is `rtl` or `ltr`; the whole panel mirrors accordingly. `native` is what the language menu shows.
4. Restart `Start-RTL-Panel.cmd`. The language appears in the menu at the top of every screen and is remembered.

Notes
- Font names in the dropdown come from the `font.<id>` keys; the theme button texts come from `theme.label` (with a `{mode}` placeholder) and `theme.system|light|dark|reading`.
- The live preview always shows Persian + English + code samples regardless of the interface language. That is intentional.
- For right-to-left languages other than Persian, set `html[lang="<code>"]` in `app/panel/panel.css` to use a suitable UI font if the default does not cover your script.
- Add a line to `docs/AGENT-LOG.md` (see [CONTRIBUTING-AGENTS.md](CONTRIBUTING-AGENTS.md)).
