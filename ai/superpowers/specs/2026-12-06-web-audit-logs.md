# Audit log pages

Spec for MY-437: the workspace log and the account log in the web app. They read
`GET /api/v1/workspaces/:slug/audit` and `GET /api/v1/admin/audit`
(`2026-12-06-workspace-audit-log.md`).

## Access

- The workspace log is `/w/<slug>/log`. The sidebar shows its "Журнал" item to an owner and an admin of
  the workspace; a member and a guest do not see it, and the address answers them with the not-found
  screen, without asking for data.
- The account log is `/admin/audit`, for the server admin only: anyone else sees the not-found screen,
  a signed-out visitor goes to the login screen first. The admin opens it from the user menu ("Журнал
  акаунтів") and from a link in the head of both admin pages.

## The page

- Events newest first, 20 to a page; the page is in the address (`?page=`). The pager appears when
  there is more than one page.
- A row: the actor (an avatar, the name and the email), a sentence about what was done, the date and
  time. The sentence is built from the type of the event, its target and its `details`, in the
  language of the interface (Ukrainian or English), without the actor and without a gendered verb.
- The sentences of the workspace log: workspace created, renamed (old and new name), address changed
  (old and new), deleted, ownership transferred (to the target), invite created, revoked and used
  (with its role), role of a member changed (from, to), member removed, member left. The account log:
  password changed, logged out on all devices, reset link created for the target, password reset by
  link, account banned (target and the reason) and unbanned (target).
- An actor or target that no longer exists reads "Видалений акаунт"; a detail the event lacks reads
  "—"; a role is shown by its name; a key of `details` the page does not use is ignored.
- A log without events shows an empty state; a failed load shows the retry alert.
