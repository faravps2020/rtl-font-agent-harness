# Rules for agents and contributors

This project is worked on by several AI agent harnesses (Codex, Claude Code, others) and by humans, one after another.
These rules exist so that **the next agent always knows what the previous ones did, which app versions each approach was
proven on, and how RTL / responsive width / fonts were achieved before**. They are mandatory, and
`node app/tools/verify-docs.mjs` enforces the machine-checkable part.

## 1. Before you start

1. Read [README.md](README.md) (index) and [ARCHITECTURE.md](ARCHITECTURE.md).
2. Read the harness page for the app you are touching: [harnesses/](harnesses/README.md). It has the version matrix, the
   current mechanism, the anchors we rely on, and the legacy approaches worth trying if a new app version breaks things.
3. Skim [LEGACY-APPROACHES.md](LEGACY-APPROACHES.md). A technique that failed on version N may work again on version N+1.
4. Read the last entries of [AGENT-LOG.md](AGENT-LOG.md).

## 2. Mandatory bookkeeping (every change)

| What you did | What you must write |
|---|---|
| Any change to code, CSS, i18n or docs | A new entry at the **top** of [AGENT-LOG.md](AGENT-LOG.md) (format below). Name yourself: agent harness + model. |
| Touched a harness (patch, selectors, anchors, CSS, discovery) | A row in that harness's **Version matrix** in `docs/harnesses/<id>.md`: app version, revision, mechanism, **your agent name**, date, status. |
| Changed what a patch writes into the app | Bump `patchRevision` in `app/server/install.mjs`. Then the matrix needs a row for the new revision. |
| Dropped, replaced or abandoned an approach | Keep it documented in the harness page, section **Legacy and history**. Never delete the knowledge. Move old code to `archive/` instead of deleting it. |
| Verified something visually | Say so (and on which app version). If you only read code or ran `check`, say that instead. Never claim more than you verified. |

### AGENT-LOG entry format

```markdown
## 2026-11-27 · Claude (Claude Code, Sonnet 5.5) · Short title of the work
- **Harness / revision:** qwenwork r4 → r5 (sidebar titles in Projects and Pinned)
- **Changed:** app/harnesses/qwenwork/qwenwork-chat.css, app/server/install.mjs
- **Verified:** `check --harness qwenwork` passes; not yet seen in the running app
- **Open / not verified:** …
```

### Version matrix format (one table per harness page, under `## Version matrix`)

```markdown
| App version | Rev | Mechanism | Agent | Date | Status / notes |
|---|---|---|---|---|---|
| 2.0.0 (build 26111901) | r5 | asar patch + electron-hook | Claude (Claude Code, Sonnet 5.5) | 2026-11-27 | active on owner's machine |
```

- `Rev` is `rN` for patchable harnesses (the value of `patchRevision`), or `-` when the harness has no patch revision
  (Kimi diagnostics, Codex native theme). For those, `App version` must contain the `testedVersion` from `install.mjs`.
- Newest rows first. Do not rewrite old rows; add a new one and mark the old one `superseded`.
- `Agent` is never blank. Use `unknown (earlier work, inferred Codex)` only for history you cannot attribute.

## 3. Project layout rules

- The repository root contains only `Start-RTL-Panel.cmd`, `Help.txt`, the public repository files (`README.md`, `README.fa.md`, `.gitignore`, `.gitattributes`) and folders. Do not add other loose files there.
- Code lives in `app/`, documentation in `docs/`, frozen history in `archive/`.
- UI text lives in `app/panel/i18n/*.json`. Never hard-code a user-visible string in HTML or JS. Add the key to `en.json`
  (the fallback) and to every other language file you can; missing keys fall back to English.
- Do not name any document `CLAUDE.md` or `AGENTS.md` (case-insensitive on Windows): agent tools auto-load those files as
  instructions. That is why the Claude harness page is `docs/harnesses/claude-desktop.md`.
- Do not copy third-party files whose licence forbids redistribution into the project (the "AI RTL" plugin was removed
  from `archive/legacy` for this reason; only our own notes remain).
- Fonts: TTF/OTF only, one folder per family with its licence file, listed in `app/inject/font-catalog.json`. Never add proprietary fonts to the distributable set
  (the owner keeps `app/fonts/iranyekan/` for his own machine; remove it, and `app/fonts/.installed-fonts.json`, before publishing). See [ARCHITECTURE → Fonts](ARCHITECTURE.md#fonts).
- Keep generated vendor icon data local to the ignored `app/icon-cache/` directory. When adding a harness, verify its installed icon through the panel and keep its original fallback mark in `app/panel/index.html`.
- Everything the panel writes for users goes to `%LOCALAPPDATA%\RTL Font Agent Harness` (override: `RTL_ES_STATE_DIR`).

## 4. Safety when testing

- Never modify a real installed app without the owner's go-ahead. Test with `check` (in-memory), with
  `RTL_ES_STATE_DIR` pointing at a scratch folder, or on a copy of the app.
- Delete your temporary folders when you are done (create them in the OS temp directory, not in the project).
- Do not click Save / Apply in the panel while testing against real installs: saving writes the settings file next to a
  patched app.

## 5. When a new app version breaks a patch

1. `node app/server/server.mjs status --harness <id>` and `check --harness <id>` show the reason code.
2. Open the harness page: it lists the anchors the inspector looks for. Re-find each in the new build.
3. If the new build removed the extension point, read the harness page's **Legacy and history** and
   [LEGACY-APPROACHES.md](LEGACY-APPROACHES.md) for alternatives (preload injection, DevTools snippet, extension CSS, native theme).
4. Add the matrix row and the AGENT-LOG entry. Update `testedVersion`.

## 6. Check before you finish

```powershell
node app/server/server.mjs check --harness <id>
node app/tools/verify-docs.mjs
```
