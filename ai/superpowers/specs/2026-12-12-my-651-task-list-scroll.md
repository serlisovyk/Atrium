# Task list keeps the scroll

Spec for MY-651: the window position on the «Список» view when the address changes.

## Today

Any change of a filter, the sort, the search or the page navigates the `_project` route, and the
router scrolls the window to the top. The data stays (`keepPreviousData`), so only the jump is
wrong.

## Behavior

- **Filters, sort, search, reset.** The window stays where it is; the table or the cards update in
  place. This holds for the table headers, the card sort selects and the filter panel.
- **Page change through the pager.**
  - The top of the table (the cards list on a narrow screen) is above the visible area: the window
    scrolls to put that top at the top of the view, smoothly; with `prefers-reduced-motion: reduce`
    at once, without animation.
  - The top of the table is visible: the window stays where it is.
- **History.** Every change is still its own history entry (the search-while-typing and the redirect
  from a page past the end still replace): back and forward restore the earlier address as before.
- The pager of the admin users and of the audit log is not changed.
