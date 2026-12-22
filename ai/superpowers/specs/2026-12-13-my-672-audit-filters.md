# Search and filters in the audit logs

Spec for MY-672: the two audit screens (`WorkspaceAuditScreen` at `workspaces/$slug/log`,
`AccountAuditScreen` at `/admin/audit`) get a search and filters over the list. The API is MY-671.

## Behavior

- **Over the list** of both screens one row holds the search («Пошук»: the address takes the text
  300 ms after the last keystroke, a history entry is replaced) and the button «Фільтри», as in the
  task list (MY-667). Active filters are chips under that row; «Скинути фільтри» ends the chip row
  and clears every filter and the search.
- **The count** on the button is the number of chips. The search is neither a chip nor counted.
- **The popover** holds, in the workspace log: «Тип події», «Автор», «З» and «По»; in the admin
  audit: «Тип події», «З» and «По» (no author: the search already finds an account by name or
  email).
  - «Тип події» is a multi-select of **groups by the object of the event**; one group is a set of
    event types and no single type is offered. Workspace log: «Проєкти» (project created, renamed,
    archived, restored, deleted), «Учасники» (role changed, removed, left, ownership transferred),
    «Доступ» (invite created, revoked, used, guest added to or removed from a project), «Простір»
    (created, renamed, address changed, deleted). Admin audit: «Паролі та сесії» (password changed,
    signed out everywhere, reset link created, password reset), «Блокування» (banned, unbanned). The
    request carries the types of the chosen groups as a comma list (`type`).
  - «Автор» is a choice from the members of the workspace (one at a time; `actorId`), or none.
  - «З» and «По» are the date field (`DateField`), both days included, UTC as the API reads them.
    Picking a «З» after the «По» moves «По» to the same day, and the other way round: the range is
    never reversed.
  - A change applies at once to the address and the request, goes back to the first page and never
    scrolls the window. Closing the popover (second click, outside click, `Escape`) works as in the
    task list; `Escape` inside an open option list or an open calendar closes only that.
- **Chips:** «Тип події: Проєкти, Учасники» (at most two names and «+N»), «Автор: Марта», «Період: 1
  груд. 2026 р. – 12 груд. 2026 р.»; with one end only «Період: від …» or «Період: до …». One chip
  per field, so the period is one chip; its × clears both days. A group or a member the screen does
  not know gives no chip and is not counted.
- **The address** keeps the state: `q`, `group` (group ids, comma list), `actorId` (workspace log
  only), `from`, `to`, `page`. A bad value is dropped, not an error; a `to` before `from` is
  dropped. A link opens the same result: chips, count and list come from the address.
- **Result:** a filter change keeps the old rows until the new ones come (no flash of a skeleton);
  the pager follows the new total. An empty answer with a filter or a search shows «Нічого не
  знайдено», «Змініть або скиньте фільтри» and the button «Скинути фільтри»; with no filter it shows
  «Подій поки немає» as before. A failed request shows `LoadError` with a retry, as before. A page
  past the end after a change goes to the last page.
- Page changes keep their behavior (the window scrolls up). The overview's «Останні події» is
  unchanged.
