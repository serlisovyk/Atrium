# List filters behind a button

**Goal:** MY-667: the behavior of `../specs/2026-12-12-my-667-list-filters.md`.

**Decisions:** none touched (`ai/decisions/` has no record about the list filters or popovers).

## The author's answers (2026-12-12, final)

- One popover everywhere; at 390 px it is as wide as the screen, no separate sheet.
- A chip shows up to two values and a count of the rest: «Статус: Пишу, У керівника +2 ×».
- The deadline filter in the popover stays a choice from the presets.

## Choices made in this plan

- **Search is not a filter for the count and the chips** (it has its own visible input); «Скинути
  фільтри» still clears it.
- **Count = chips**, one per field with at least one known value, so the count and the row never
  disagree while the options load.
- **Popover:** `popover="auto"` and Floating UI through `usePopoverPlacement`, as the project
  description of MY-665. That logic (id, refs, toggle, `Escape`) moves from `useProjectDescription`
  (the archive keeps its name) to a shared `usePopoverPanel` in `shared/hooks` (a refactor commit),
  and `useTaskListFiltersPanel` adds the one rule of this panel: `Escape` on an expanded option list
  is only the list's (`preventDefault` so the browser does not close the panel too).
- **Narrow screen:** the panel is `calc(100vw - 2 * var(--space-4))` wide, so Floating UI's `shift`
  keeps it inside the screen; no `!important`, no media-query code in the hook.
- **Reset:** the key stays «Скинути фільтри» (the nothing-found state uses it too); the one in the
  chip row is shown only with a chip.
- **Components:** `TaskListFilters` (toolbar), `TaskListFiltersPanel` (button and popover),
  `TaskListFilterChips`; the hook `useTaskListFilters` gains `chips`, `activeCount`, `removeFilter`;
  the pure `formatFilterValues` util makes the «a, b +2» text.

- **Found while building:** a `toggle` of the nested option list reached the panel's handler through
  React, so `usePopoverPanel` now reacts only to its own panel's event. The list's grid column
  (`.list`) is `minmax(0, 1fr)`: a wide table stretched the page, and the toolbar with it. The panel
  drops the focus outline (the container is only focused so `Escape` works).

## Tasks (commits)

1. `docs:` this plan and the spec.
2. `refactor:` `usePopoverPanel` in `shared/hooks`, `ProjectDescription` calls it, the thin
   `useProjectDescription` goes (existing tests stay green).
3. `feat:` the toolbar, the popover, the chips and the count, test first: `formatFilterValues`, the
   button with the count, the fields in the popover, the chip from the address, × on a chip, the
   reset, no `Прибрати` regression; the old grid tests move to the popover.
4. `docs:` the map of the task list, README if the text is now wrong.

## Verification

The checks of `AGENTS.md`, per package tests, and by hand in the browser on a demo project: mouse
and keyboard, two statuses, chip and count, ×, reset, a reload keeps the filters, no scroll jump,
390 px, light and dark.
