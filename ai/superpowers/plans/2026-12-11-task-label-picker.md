# Choosing the labels of a task

**Goal:** MY-611: a multi-select with search in `packages/ui` and the field «Мітки» of the task
dialog on it. Behavior: the spec of the same name. No change to `apps/api`; `packages/shared` only
exports `TASK_LABELS_MAX`, which existed but was not public.

## Author's decisions (2026-12-11, final)

- A label created from the search gets the next colour of the palette by the number of labels in the
  project (new labels differ), not the API default.

Nothing else is left to decide; no stop for approval.

## Choices made in this plan

- **`MultiSelectField` in `packages/ui`** (`multi-select-field`), named like `SelectField`: the
  Popover API (`popover="manual"`) for the list, placed by `usePopoverPlacement` with a `size`
  middleware so it is as wide as the control. A manual popover is closed by the component (Escape,
  focus leaving, outside click): the focus must stay in the input, which an `auto` popover's light
  dismiss fights with. The state and keys live in `useMultiSelectField` (open, query, active index,
  create-in-flight); the filtering is a pure util with its own spec. It is generic: `options`
  (`value`, `text`, optional `content`), `value`, `onChange`, optional `onCreate` with its row text,
  `max`, and every string as a prop. The Escape that closes the list is `preventDefault`ed so the
  native dialog around it stays open; this is checked in the browser, not only in jsdom.
- **Rows and chips are plain `ui` markup** (a check from `lucide-react`, `ICON_STROKE_WIDTH`); the
  chip of an item is its `content` plus a remove button, not `LabelChip` itself (the field stays
  generic; the caller passes a `LabelChip` as `content`).
- **The field saves on every change**, outside the task `Form`: a new field type in `shared/forms`
  would carry a second kind of value, a `Controller` and a create-in-the-middle action, while the
  picker's changes are each a complete request anyway. `TaskLabels` (`features/tasks`) sits between
  `Form` and `TaskSubtasks`; `useTaskLabels` holds its logic: the labels through `useLabelsQuery`
  and the create through `useCreateLabel` (exported by `features/labels`, which never imports
  `tasks`), the save through the existing `useUpdateTaskMutation` (it invalidates the task list,
  which the board and the feed read, and resolves after the refetch). While a save runs the field is
  `isBusy` and ignores changes, so two quick clicks cannot send two sets built from one old set. No
  optimistic patch.
- **Access** is `getTaskAccess(...).canEdit`: false for a guest and in an archive, so the field is
  disabled there. A guest still reads the labels (the `GET` is open to them).
- **The next colour** is `getNextLabelColor(count)` in `features/labels/utils`, over the values of
  `STATUS_COLOR`: `palette[count % palette.length]`; its spec covers zero, the wrap and a count past
  it.
- **Errors** are read with `parseApiError`: `fieldErrors.labelIds` is `INVALID` → refetch the labels
  and show `tasks.labels.invalid`; `fieldErrors.name` is `NAME_TAKEN` → `errors.field.NAME_TAKEN`;
  else `tasks.labels.saveError`. The message is local state of the hook (UI state, cleared by the
  next success).
- **Tests stubs:** `stubTasksApi` gets `rejectLabels(isRejecting)` (a `PATCH` with `labelIds`
  answers `400` `{ labelIds: INVALID }`); creating and `NAME_TAKEN` are already in `stubLabelsApi`,
  which wraps the tasks stub.

## Tasks (commits on the branch)

1. `docs:` this spec and plan (one commit, before any code).
2. `feat:` `MultiSelectField` in `ui` with its spec (filter util, hook, component, CSS module,
   export). Test first: the spec for the keyboard, filtering, create row, limit, disabled and ARIA
   is written and seen red before the component exists.
3. `feat:` `getNextLabelColor` and the field «Мітки» of the task dialog: spec of the util and the
   `task-details`/`task-labels` component specs first (choose, clear, search, create with the
   colour, the limit, a guest and an archive, the two errors, the keyboard), then `TaskLabels`,
   `useTaskLabels`, locale keys in `uk` and `en`, the stub change.
4. `docs:` `ai/map/web.md` and `ai/map/packages.md` (trim `web.md`: it is at its limit).

## Verification

The checks of `AGENTS.md`, then by hand in the browser against my own API on port 3611 and the web
app on 5611: a member in the dialog of `WEB-3` types `bug`, creates the label from the search, sees
the chip in the field, on the board card and the history row; desktop and 390 px; mouse and keyboard
only (arrows, `Enter`, `Escape` that leaves the dialog open, `Backspace`); light and dark; a guest
and an archived project; a label deleted in another tab (`INVALID`); a taken name.
