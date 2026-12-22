# Checkboxes in the task description

**Goal:** MY-636. Behavior is in `../specs/2026-12-14-my-636-description-checkboxes.md`. Web only:
`apps/api`, `packages/shared` and `packages/ui` do not change.

**Decisions:** `react-markdown-single-renderer` (extended by a new record),
`queries-layer-and-api-query-keys`, `events-invalidate-the-cache`.

## Author's answers (issue, 2026-12-14)

- `remark-gfm` in the shared renderer: yes, the author's «yes» for the new dependency
  (`ai/rules/scope.md`). Tables, strikethrough and autolinks appear everywhere the renderer is used;
  raw HTML stays off. A dated record in `ai/decisions/` (GFM in the renderer).
- Someone else's edit while the dialog is open: the item is toggled in the latest description from
  the query cache (realtime events keep it fresh) and sent with the ordinary task `PATCH`;
  simultaneous edits: the last write wins. The API does not change.
- No «3/5» counter on the board card.
- Click or Space toggles exactly that item's marker in the source markdown; optimistic with rollback
  and a toast on error; only someone who can edit the task toggles, the others get `disabled`
  checkboxes; comments are read-only.

## Choices made in this plan

- **Which item was clicked: source offsets, not a count.** `react-markdown` hands every custom
  component a `node` with its `position`. The `li` of a task item knows the offset of its marker in
  the source; the checkbox `input` has no position. A custom `li` (for items with the
  `task-list-item` class) provides `{ offset, label }` through a small context to the `input`, which
  is always its direct child. A code block is never a list item, so it is never counted, and
  identical lines or nesting cannot confuse it.
- **Flipping the source:** `toggleTaskItem(source, offset)` (a util of `shared/markdown`) matches a
  list marker followed by `[ ]` / `[x]` / `[X]` at the offset and flips the one character; if
  nothing matches there it returns the source unchanged and nothing is sent.
- **API of the component:** `Markdown` gets an optional `onChange(nextSource)`. With it the
  checkboxes are enabled and a toggle calls it with the new text built from the `children` the
  component renders (the latest value); without it they are `disabled`. So comments need no change,
  and the task description passes `onChange` only when `canEdit`.
- **A context, not per-render components:** `components` of `react-markdown` must keep one identity,
  otherwise every toggle would remount the list and the checkbox would lose focus. The toggle
  callback therefore travels in a context (`MarkdownToggleContext`); `MARKDOWN_COMPONENTS` stays a
  constant.
- **Latest text:** `TaskDescription` already renders `task.description` from the project task list
  in the cache; the optimistic update of `useUpdateTaskMutation` rewrites it at once (and restores
  it on an error), and events refresh it. So `onChange` just calls `saveField('description', next)`
  of `useSaveTaskField`, which sends the ordinary `PATCH` and shows the existing `tasks.saveError`
  toast. No new queries or strings. A hook `useToggleTaskDescription` is not needed:
  `useTaskDescription` returns `toggle`.
- **Name of a checkbox:** `getTaskItemLabel(node)` takes the text of the item's own children,
  skipping nested `ul` and `ol`, so a screen reader hears the step and not the sub-steps.
- **Styles:** the item's `li` gets a CSS-module class (no bullet, the checkbox sits at the start,
  `accent-color` from the tokens); tables get borders from tokens and `overflow-x: auto`; `del`
  needs none. Nothing global.

## Changes

- `apps/web/package.json`, `pnpm-lock.yaml`: `remark-gfm`.
- `shared/markdown`: `Markdown` with `remarkPlugins` and the `onChange` prop; the components
  `MarkdownTaskItem`, `MarkdownCheckbox`; the context; the utils `toggleTaskItem` and
  `getTaskItemLabel`; types; styles.
- `features/tasks`: `useTaskDescription` returns `toggle`; `TaskDescription` passes it as `onChange`
  when `canEdit`.
- Docs (own commit, after the code): the record `2026-12-14-gfm-in-the-markdown-renderer.md` and its
  index, the `react-markdown-single-renderer` consequences line about plugins, the maps
  `ai/map/web/folders.md` and `features/tasks.md`, the README feature line, the two superpowers
  indexes.

## Tests first

- `toggleTaskItem`: flips ` ` to `x` and back (`X` too), `*`, `+`, `1.` markers, a nested item,
  identical lines (only the given offset), no match returns the text unchanged.
- `Markdown`: `- [ ]` is a checkbox, `- [x]` is checked, disabled without `onChange`; a click calls
  `onChange` with only that item flipped (identical lines, nested items); a fenced block with
  `- [ ]` gives no checkbox; a table and `~~strike~~` render; raw HTML still shows as text; the
  existing renderer tests stay.
- `TaskDescription`: a checkbox from the description; a click sends `PATCH { description }` with one
  marker flipped, the checkbox flips at once; Space on the focused checkbox toggles; a member
  without the right sees `disabled`; a server error restores the checkbox and shows the toast; the
  toggle uses the latest cache text (the description changed in the cache after the dialog opened).
  `TaskComment`: the checkbox is `disabled`.

## Verification

The checks of `AGENTS.md`; by hand in the browser (own ports): the two states, mouse and Tab +
Space, desktop and 390 px, light and dark, a member without the right, a guest, two tabs, a table
and strikethrough in a comment and a description.
