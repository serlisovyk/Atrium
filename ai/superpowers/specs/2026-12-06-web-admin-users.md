# Admin users page

Spec for MY-433: `/admin/users`, the server admin's list of accounts. The endpoints are in the admin
API plan; why the admin is one address of `ADMIN_EMAIL`: the API plan.

## Access

- `GET /api/v1/auth/me` answers `isServerAdmin`: `true` only for the account whose email is
  `ADMIN_EMAIL`, `false` for every other account and for all when `ADMIN_EMAIL` is unset.
- Anyone else who opens `/admin/users` sees the same page as for an unknown address. A signed-out
  visitor goes to the login screen first, as on any signed-in route. The user menu shows "Users"
  only to the admin.

## The page

- A search field (email or name) and a list, newest account first, paged. The search and the page
  are in the address (`?searchTerm=&page=`); a new search returns to page 1.
- A row: name, email, the date of registration, and for a banned account the ban date and the
  reason.
- Actions of a row: "Ban" (a dialog with a required reason), "Unban" (a confirmation), "Reset link".
  The signed-in admin's own row has no ban or unban.
- "Reset link" makes a link and shows it in a dialog with a "Copy" button. The link is shown once:
  after the dialog closes it is gone, a new one is made by asking again.
- A failed load shows the retry alert; an empty search shows an empty state.
