# Cursor: hand-edited core stylesheet (note only)

Legacy file (not copied, 934,799 bytes): the hand-edited `workbench.desktop.main.css` from the owner's earlier Cursor installation
(minified, one rule per ~line, file date 2025-04-25, Cursor version not recorded inside it).

Findings after comparing it with the stylesheet of the currently installed Cursor 3.21.16
(`resources\app\out\vs\workbench\workbench.desktop.main.css`, 1,280,193 bytes):

- No Persian font names, no `[dir]` / `:dir()` selectors, no RTL detection. The 12 `direction:rtl` rules in it are Cursor's
  own (left-side ellipsis of file paths such as `.aicontext-filename`, `.context-list-item-subtitle`).
- The one value that looks hand-edited (inference): `.monaco-workbench{ ... --composer-max-width:unset }`.
  In the current stock file the same rule says `--composer-max-width:840px`. `.composer-bar` uses
  `max-width:var(--composer-max-width)`, so `unset` removes the 840 px cap and lets the chat/composer column fill the pane.
- So the "technique" was: edit one CSS variable in Cursor's core CSS to get full-width chat. The extracted rules are in
  `composer-width-rules.css`.

Things to check before reusing the idea on a new Cursor (from the current install, read-only look):
`product.json` lists a checksum for `vs/workbench/workbench.desktop.main.css` (so an edited file will likely trigger the
"installation is corrupt" style warning; effect not tested), and Cursor now also ships `workbench.glass.main.css`.
