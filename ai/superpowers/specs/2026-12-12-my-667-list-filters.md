# List filters behind a button

Spec for MY-667: the filters of the «Список» view (`features/task-list`, `TaskListFilters`). Web
only, no API or shared change.

## Behavior

- **Over the table** one row holds the search («Пошук», as before: the address takes the text 300 ms
  after the last keystroke, a history entry is replaced) and the button «Фільтри». The grid of empty
  fields is gone.
- **The count** on the button is the number of active filters (a filter is one field: status,
  assignee, labels, priority, deadline, sprint), not the number of chosen values: two statuses count
  as 1. No count while none is active. The search is not a filter here: it is visible in its own
  input, so it is neither counted nor a chip.
- **The popover** opens from the button (click, Enter or Space) and holds the same
  `MultiSelectField`s (the sprint one only with sprints on). A change applies at once to the address
  (`parseTaskListSearch`) and the request, goes back to the first page and never scrolls the page. A
  second click, a click outside or `Escape` closes it, and `Escape` returns the focus to the button;
  `Escape` on an open option list closes only the list. The deadline stays a choice from the
  presets. The button has `aria-expanded`.
- **At 390 px** it is the same popover, as wide as the screen minus the page margin (no sheet, no
  dialog); the fields stand one per row. On a wide screen they stand in two columns.
- **Chips:** every active filter is a chip in a row under the toolbar, built from the address
  params: «Статус: Пишу, У керівника +2 ×», the field name, at most two values and «+N» for the
  rest. The × (name «Зняти фільтр: Статус») removes the whole filter. A value the project does not
  know (a deleted status) gives no chip and is not counted.
- **«Скинути фільтри»** stands at the end of the chip row, shown only while a chip exists, and
  removes every filter and the search; the view, the sort and the page size are kept. The
  nothing-found state keeps its own reset.
- With no filter the chip row is not drawn, the page does not jump when it appears: a filter change
  never scrolls (`resetScroll: false`, MY-651). The option lists keep the MY-652 look.
- A link with params opens the same filtered list: chips and count come from the address.
