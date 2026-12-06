# Page past the end

Spec for MY-466: a page number past the last page on the three paged screens, the workspace log
(`/w/<slug>/log`), the account log (`/admin/audit`) and the user list (`/admin/users`). It changes what
`2026-12-06-web-audit-logs.md` and `2026-12-06-web-admin-users.md` say about a page past the end.

## Behavior

- Once a page has loaded and its number in the address is greater than the number of pages, the screen
  goes to the last page. The address changes to that page, and the history gets no new entry (the back
  button leaves the screen, it does not return to the missing page).
- A list with no records at all goes to page 1: the address loses `?page`. The other search params of
  the screen (`searchTerm`) stay.
- Page 1 is never moved, so an empty log or an empty search result shows its empty state.
- Nothing moves while the page is loading, while the previous page is still shown during a switch, or
  after a failed load: the retry alert stays, and the address is not touched.
- A move happens once: on the last page the number is no longer past the end.
