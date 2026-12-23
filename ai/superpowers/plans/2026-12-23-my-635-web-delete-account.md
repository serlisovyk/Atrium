# MY-635: deletion of the account (web)

Spec: `ai/superpowers/specs/2026-12-23-my-635-web-delete-account.md`. The API:
`2026-12-23-my-634-api-delete-account.md`. Decisions that hold: `account-deletion-removes-the-row`,
`sockets-end-with-the-session`, `toast-lives-in-the-open-dialog`, `errors-translated-by-code`,
`config-driven-forms`, `accessibility-checked-by-lint-and-axe`, `visual-style-white-on-dark-orange`.

## Where things live

- `features/auth`: deletion is the end of a session, beside logout and «logout everywhere»:
  `authService.deleteAccount`, `useDeleteAccountMutation`, `DeleteAccountSection`, the dialog, its
  form and the list of owned workspaces. `features/account` would close a cycle with `auth`.
- `shared/utils/get-person-name` and `shared/components/person-avatar`: the one shared piece for a
  person who is gone. `Avatar` of `packages/ui` gets `isAnonymous`.
- `shared/forms`: `isSubmitDisabledUntilDirty`, the submit waits for something typed.
- `packages/ui`: `Button` gets the variant `danger`.
- `shared/realtime`: `pauseConnection` / `resumeConnection`.

## The session after a `204`

The API ends the sockets before it answers, and the handler of a server disconnect refreshes. So the
tab closes its socket before the request and opens it again only if the request fails. After the
`204`: the token is forgotten, the router goes to `/login?deleted=true`, then `closeSession` (as
logout). No logout and no refresh call. Other tabs end up at the login through their socket, as
after a logout.

## Places where a person is shown

| Place                       | On `null` today              | After                         |
| --------------------------- | ---------------------------- | ----------------------------- |
| comment of the feed         | name, avatar with initials   | name, grey avatar             |
| event of the feed: actor    | name                         | shared name                   |
| event of the feed: assignee | name                         | shared name                   |
| time entry                  | name                         | shared name                   |
| attachment                  | name                         | shared name                   |
| search: comment             | name                         | shared name                   |
| trash: who deleted          | no name                      | shared name                   |
| time report: people         | «Видалений акаунт»           | shared name                   |
| analytics: workload         | «Видалений акаунт»           | shared name                   |
| audit log: actor and target | «Видалений акаунт», initials | shared name, grey avatar      |
| notification: actor         | nothing                      | shared name (not for due set) |
| assignee of a card or a row | nothing: the API unassigns   | unchanged                     |
| creator of a task           | never shown                  | unchanged                     |
| saved items                 | hold no person               | unchanged                     |
| mention in a markdown text  | «@невідомий»                 | unchanged: not in the members |

## Verification

Tests first per behavior; `pnpm verify`, `pnpm size`, the Playwright scenarios; a real stack and
headless Chrome: wrong password, owner with members, deletion with a second tab, login with the old
data, the feed of another member, a server admin; 1280 and 390 px, keyboard, both schemes.
