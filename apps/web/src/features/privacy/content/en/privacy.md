Atrium keeps only what it needs to work. There is no analytics, no advertising and no tracker, and nothing is sent to third parties: the fonts and the scripts come from the same server as the app.

## What the server stores

- **Account:** name, email, the password as an argon2 hash (the server never stores the password itself), the language, theme and accessibility settings (text size, contrast, underlined links, less motion) you chose and the workspace you opened last. If you sign in with GitHub: the GitHub user id and the verified primary email of that account. If you sign in with Google: the Google account id and the verified email of that account.
- **Work:** workspaces and your role in them, projects, tasks and their history, comments, time tracking and timers, sprints, labels and templates.
- **Sessions:** for every sign-in the server keeps a hash of the refresh token, the session number and the times it was created and expires. The device and the browser are not recorded.
- **Audit log:** events such as invitations, role changes, removed members, projects created or deleted, a password change or a ban: the type, who did it, whom it concerns, the time, the names, roles and ids involved. There is no password or token in the log.
- **Request logs:** one technical line per request: the method, the path without the query, the status, the duration, the request id and the ids of the user and of the workspace when there are any. Request bodies, passwords, tokens and cookies are never written.
- **Protection against password guessing:** the counters live in Redis, not in the database. Failed sign-in attempts are counted per email (the key holds the email address itself) and disappear an hour after the first attempt, or after a successful sign-in or a password reset. The request rate is counted per client IP address and route: the key holds only a SHA-256 hash, and the counter lives from one minute to an hour depending on the route.

## The atrium_refresh cookie

Atrium sets two cookies, both needed to sign in, so there is no consent banner.

- It holds the refresh token, with which the app gets a short access token without asking for the password again.
- The cookie is `httpOnly` (page scripts cannot read it), `SameSite=Strict`, carries the `Secure` flag on a production server and is sent only to the path `/api/v1/auth`.
- It lasts 30 days; every refresh of the session issues a new token and a new term, and signing out removes the cookie.
- The server keeps only a hash of the token.
- The access token lives 15 minutes in the memory of the tab and never reaches the browser storage.

## The atrium_oauth cookie

It exists only during a sign-in with GitHub or Google.

- It holds two random values that tie the return from GitHub or Google to your browser. There is nothing about you in it.
- The cookie is `httpOnly`, `SameSite=Lax`, carries the `Secure` flag on a production server, is sent only to the path `/api/v1/auth/oauth` and lasts at most 10 minutes: the return from the provider removes it.
- The provider you choose learns that you are signing in to Atrium; Atrium reads your profile and email once and does not keep the token of GitHub or Google.

## Browser storage

Only what you chose or typed in this browser stays here. There is no token and no data of other people in it.

- `atrium.theme`: the theme you chose (light, dark or the system one).
- `atrium.language`: the interface language you chose.
- `atrium.accessibility`: the accessibility settings you chose: text size, high contrast, underlined links, less motion.
- `atrium.sidebar`: whether the sidebar and the list of projects in it are collapsed.
- `atrium.burndown.<workspace>.<project>`: whether the sprint chart under the sprint bar of that project is open.
- `atrium.draft.<user>.<task>.<comment|description>`: the draft of a comment or a description you have not sent yet, with the time it was saved. It is removed when you send, save or discard it, after 7 days (checked when the app starts) and when you sign out: then every draft goes.
- `atrium.onboarding.<user>.<workspace>`: that you hid the «First steps» card on the overview page of the workspace. It goes when you sign out.
- `atrium.recent.<user>`: the keys and titles of the tasks you opened last (at most 8, with the time), for the empty search field. They go when you sign out.
- `atrium.commands.<user>`: how many times you ran each command of the search palette, to list the frequent ones first. They go when you sign out.
- `atrium.reloadedAt` in `sessionStorage`: the time of the automatic page reload after the app was updated. It lives in this tab only and keeps the page from reloading again and again.

## Who sees what

- Members of a workspace see it by role. An owner, an admin and a member see every project; only an owner and an admin see the log of the workspace. A guest sees only the projects they were added to, with their tasks and comments.
- A server admin sees accounts only: the name, the email, the registration date, the ban state and the account log (a password change, a sign-out everywhere, a password reset link, a ban). Workspaces, tasks and comments are out of their reach.

## How long it is kept

- The audit log is kept without deletion: its entries cannot be changed or removed.
- A nightly job (03:00 UTC) deletes an expired refresh token; an invitation 30 days after it expired or was revoked; a password reset link right after it expires or is used.
- A deleted task stays in the trash of its project for 30 days (an owner or an admin can empty the trash earlier), then the nightly job deletes it for good together with its subtasks, history and comments.
- The same job stops a time-tracking timer left running for more than 12 hours: the time entry it leaves is exactly 12 hours.
- Request logs go to the output of the server process; the application sets no period for them, they are kept as long as the server's operator keeps its output.

## Deleting your account

You can delete the account yourself: “Security” → “Delete account”, with your current password. The server erases the email, the name, the password, the avatar, the sessions, the tokens, the notifications and the saved items, and the workspaces where you are alone, with everything in them. Tasks, comments, history, time entries, files and log records in shared workspaces stay: “Deleted user” takes the place of your name as the author, and the texts themselves are not edited. The account cannot be restored and its data cannot be exported.

## How to get in touch

With questions about your data, ask the owner of your workspace or the server administrator.
