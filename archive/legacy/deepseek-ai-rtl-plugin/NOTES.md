# Third-party "AI RTL for DeepSeek Harness" plugin: notes (my own summary)

The plugin is licensed "All Rights Reserved" (see `LICENSE`: personal, non-commercial use; no copying, modifying or
redistributing). For that reason only the manifest, the licence and two trivial config files are archived here. The
original folder (with `dist\client.js`, README, icon, Vazirmatn font) stays outside this project.

What the archived files show (all read directly):

- `package.json`: `dsh.client = { platform: "web", immediately: true, inject: ["@deepseek-ai/dsh-client-ui-conversation", "@deepseek-ai/dsh-client-ui-chat"] }`
  and `dsh.bundle.patch = "./dist/cordis.patch.yml"`. This is the manifest shape DeepSeek Harness expects for a client plugin.
- `cordis.patch.yml`: `- insert: - id: ai-rtl-dsh, name: ai-rtl-dsh` (adds the plugin to the Cordis plugin graph).
- `index.js`: empty host half (`export function apply() {}`); all behaviour is in the client bundle.

What I found in the (minified, jQuery-bundled) `dist\client.js` and README without running it:

- Registers a header button in the slot `conversation.session.header.utilities`.
- Direction engine: batched `MutationObserver` + `IntersectionObserver`, three algorithms (`advanced_full` default,
  `advanced_section`, `first_word`), per-block `dir`/`text-align`, restores the original values when switched off.
- Marks `<html>` with `data-ai-rtl-*` attributes (`data-ai-rtl-owner`, `data-ai-rtl-dsh`, ...) so the plugin and the
  author's browser extension do not both write direction. Sets `body.ai-rtl-on` and a class `AiRtlHarnessFont` on
  processed blocks, with `font-family: Vazirmatn, sans-serif !important`; code (`pre, code, kbd, samp, [data-code-wrap]`,
  `.katex-display`) stays LTR.
- Contains code that fetches `https://api.ai-rtl.ir/api/tools/notices` and shows banners/donation links
  (cached in localStorage). I did not run it; this is from reading the bundle. Treat the plugin as "phones home".
