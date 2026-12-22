# Privacy page

Spec for MY-589: the web side only; no change to `apps/api` or `packages/shared`. The mechanism
(markdown texts per language, a `uk` fallback, the `Markdown` renderer) is the help one
(`2026-12-14-my-587-help-section.md`).

## The page

- `/privacy` is open to everyone, with or without a session, in a layout of its own: the header of
  the help (the language and theme menus, «Увійти» for a guest, «До застосунку» with a session) and
  no sidebar.
- The tab title is `Конфіденційність · Atrium`.
- Top to bottom: one `h1` «Конфіденційність», the line «Остання зміна: <date>» (the date is a
  constant next to the texts, written for the current language), then the text.
- The text is a markdown file per language (`uk`, `en`), `##` parts, no `h1`, no links; a missing
  translation shows `uk`. Changing the language changes the text and the date at once.

## What the text says (every fact is read from the code)

- **What the server stores:** the account (name, email, the argon2 hash of the password, language
  and theme, the last workspace), the work (workspaces and roles, projects, tasks and their history,
  comments, time, sprints, labels, templates), the sessions (the hash of a refresh token, the
  session id, the times of creation and expiry; no device, no browser), the audit log (type, who,
  whom, time, names, roles and ids; never a password or a token).
- **The cookie `atrium_refresh`:** the only cookie; `httpOnly`, `SameSite=Strict`, `Secure` in
  production, path `/api/v1/auth`, 30 days (`REFRESH_TOKEN_TTL_MS`), renewed with every refresh,
  removed on logout; the server keeps only its hash. The access token lives 15 minutes in the memory
  of the tab, never in storage. No consent banner: the cookie is the login itself.
- **The browser storage:** `localStorage` `atrium.theme`, `atrium.language`, `atrium.sidebar`,
  `atrium.burndown.<workspace>.<project>` and the drafts
  `atrium.draft.<userId>.<taskId>.<comment|description>` (removed when sent or saved or discarded,
  after 7 days at app start, on logout); `sessionStorage` `atrium.reloadedAt` (the time of an
  automatic reload after an update, of this tab only).
- **Who sees what:** members of a workspace by role (owner and admin: everything and the workspace
  log; member: every project; guest: only the projects they were added to, the tasks and comments
  there); the server admin sees accounts only (name, email, date, ban) and the account log, never a
  workspace, task or comment.
- **How long:** the audit log is kept, nothing deletes it; an expired token, invite or reset link
  stops working, but a scheduled clean-up of them is not there yet (said so, no promise).
- **No analytics, no trackers, nothing sent to third parties.** Contact: «зверніться до власника
  простору або адміністратора сервера».
- No line about deleting an account: it is not built (MY-634, MY-635 adds the line).

## Links to the page

- the footer of the login and registration cards (under the «Ще немає акаунта?» line), the account
  page, the help home. The text of the link is «Конфіденційність» / "Privacy".

## Checks

- A guest opens `/privacy` and sees the `h1`, the date and the text in the current language; the
  English text appears after the language change; both languages have a text and the same `##`
  parts.
- Every `atrium.*` key written in the code is named in both texts (a test reads the constants
  files).
- The three places link to `/privacy`.
