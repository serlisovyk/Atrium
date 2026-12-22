# Protected Routes and Logout

Spec for MY-412: the shell only for a signed-in user, the return to the original address, the
redirect of a signed-in visitor away from the auth screens, and the logout button. The screens are
in `2026-12-05-auth-screens.md`, the session in `2026-12-05-web-session.md`; why the guards are
router guards is the decision `route-guards-in-the-router`.

## Who sees what

| Route                          | Without a session           | With a session |
| ------------------------------ | --------------------------- | -------------- |
| the shell: `/` and every other | `/login?redirect=<address>` | the screen     |
| `/login`, `/register`          | the screen                  | `/`            |

- The address in `redirect` is the path, the query and the hash of the page that was asked for, for
  example `/login?redirect=/` for `/`.
- The check waits for the session to be restored: a reload with a valid refresh cookie opens the
  page that was asked for, with no flash of `/login`. While the restore runs nothing of the shell
  shows.
- The guards run when the address changes, including Back and Forward; a session that ends while a
  screen stays open does not move the screen.

## Return after a sign-in

- After a login the app opens the address of `redirect`; without it, `/`. After a registration it
  opens `/`.
- The sign-in replaces the `/login` entry of the history, so Back does not return to the form.
- `redirect` is accepted only as an internal path: it starts with `/` and stays on the same origin
  once resolved. `https://example.com`, `//evil.com`, `/\evil.com`, an empty value, a value that is
  not a string and a value with a scheme all lead to `/`.

## Logout

- The header has a user menu after the theme menu: its button shows a user icon and, from 768 px,
  the user's name; its accessible name is the user's name. It opens a menu with one item, «Вийти» /
  «Log out».
- The item calls `POST /auth/logout`. On success the session ends (the token, the user and every
  other cached query, so no data of the user survives in the tab) and the app opens `/login`,
  replacing the current history entry. Back does not open the shell: an entry of the shell that is
  still behind it redirects to `/login?redirect=<address>`.
- If the request fails, the session stays and nothing changes on screen.
- The menu works from the keyboard like the language and theme menus.

## Translation

New key in both locales: the log out item. The menu label is the user's name.

## Not in this change

A redirect on the registration screen; a message for a failed logout (it needs the toast of
`packages/ui`); moving the screen when the session ends in the background; workspaces and `/w/$slug`
(MY-419); the invite link (MY-425); browser scenarios (MY-413).
