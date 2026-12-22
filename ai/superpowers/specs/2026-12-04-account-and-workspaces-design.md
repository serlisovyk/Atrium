# Account and workspaces: design

Date: 2026-12-04 · Status: approved

Marks: **[author]** is a decision the author made in the brainstorm on 2026-12-04. **[proposed]** is
Claude's call the author has not discussed; the author's approval of this spec confirms it, and the
plans build it as written.

## Intent

Milestone 2 makes Atrium the first version that can be shown as a product. A person registers, logs
in, creates a workspace or joins one by an invite link, and works inside the app shell: sidebar,
header, workspace switcher, language and theme. Members get roles, and what they do with roles and
accounts is recorded. The modules of later milestones (tasks, planner, documents, chat) are shown in
the sidebar as coming soon, so the product already shows where it grows.

It serves the thesis (information security, section 1.5.2 of the guidelines: auth, roles, isolation,
rate limiting, an audit log) and the portfolio (an own component library with themes, a real auth
flow, a typed router and forms). It is phase 2 of the design spec: phase 1, the foundation, is
project setup only, and this is a body of product work of its own **[author]**.

## Goals

- Every flow of this document works end to end in the browser, in Ukrainian and English, in the
  light and the dark theme, at desktop width and 390 px.
- No user can see or change another user's account or a workspace they are not a member of.
- The base is reusable: every later module gets auth, membership checks, the shell, the components
  and the audit log without bringing its own.

## Non-goals

- Email of any kind: no verification, no password reset by email, no notifications by email. Not
  planned for a later milestone either **[author]**.
- File storage, including avatar uploads: moved to the extensions milestone **[author]**.
- OAuth, SSO, two-factor auth.
- Projects, and therefore any real difference between member and guest (milestone 3).
- Real-time updates of members or workspaces (WebSocket arrives with the board).

## Anti-goals

- A tutorial-looking auth screen and shell: the components and the look are the project's own.
- A workspace admin able to reach an account: passwords and blocking belong to the server admin only
  **[author]**.
- Half-done slices: each slice below is finished and shown before the next starts.

## Constraints

- About 15 hours a week; the milestone aims at 2027-01-17. If the slices do not fit, the date moves
  and the order and the scope stay **[author]**.
- The existing rules hold: `ai/rules/security.md` (isolation, `404` for a stranger's record,
  tokens), `ai/rules/api.md` (error envelope, zod contracts in `@atrium/shared`), the API layout of
  decision `api-layout-after-swoosh`, the auth of decision `own-jwt-auth`.
- The interface is Ukrainian first, English second.

## Approaches

How to build it **[author]**:

| Approach                                                         | Trade-off                                                     | Outcome    |
| ---------------------------------------------------------------- | ------------------------------------------------------------- | ---------- |
| Vertical slices: API, screens and tests per slice, shown in turn | Each slice can be shown; some shared parts arrive in pieces   | **Chosen** |
| By layer: the whole API, then the whole web app                  | Nothing to show until the end, against the design's anti-goal | Rejected   |

How people join and recover access without email **[author]**:

| Approach                                                                                    | Trade-off                                                                                                          | Outcome    |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------- |
| Links instead of letters: invite links by workspace admins, reset links by the server admin | Nobody knows another person's password; one mechanism (a one-time token in a link) for both; links go by messenger | **Chosen** |
| A "create user" form with a temporary password and a forced change                          | Familiar from corporate tools; the admin knows the password, and an existing account still needs an invite         | Rejected   |

Libraries **[author]**: React Hook Form with the zod resolver for forms (over TanStack Form);
i18next with react-i18next and typed keys (over Lingui or Paraglide); `argon2` for password hashes,
allowed to run its install script in `pnpm-workspace.yaml`; `@nestjs/jwt` and `cookie-parser`;
`@nestjs/throttler` for rate limits; overlays on the native `<dialog>` and the Popover API, wrapped
as components of `packages/ui`, with Floating UI for positioning only. The theme lives in a Zustand
store persisted to the browser (later synced with the account) **[author]**; the language stays
i18next's own state, not copied into a store; the access token lives in the auth module's memory.

## Slices

In this order **[author]**; each ends shown in the browser.

1. **UI base and shell.** `packages/ui` with the tokens and both themes (moved from `apps/web`), the
   first components; TanStack Router with file-based routes; i18next with Ukrainian and English; the
   shell with the sidebar, the header and the coming-soon items. The health placeholder of the home
   page is deleted **[author]**.
2. **Auth.** Register, log in, refresh, log out; the auth guard; the login and register screens;
   rate limits.
3. **Workspaces.** Create, switch, overview, members and roles, settings, delete, transfer
   ownership, leave.
4. **Invite links.** Create, list, revoke; the join flow for a logged-in and a new person.
5. **Account page.** Name, password, language, theme, log out everywhere.
6. **Server admin and audit log.** The users page, reset links, blocking; the audit log and its
   pages.

## Accounts and sessions

- Registration is open to anyone: email, name, password **[author]**. The email is trimmed and
  lowercased and unique; the password is 8 to 128 characters **[proposed]**.
- Login answers the same `401` for an unknown email, a wrong password and a blocked account.
- The access token is short-lived (15 minutes **[proposed]**) and kept in the web app's memory only.
- The refresh token lives in an `httpOnly`, `SameSite=Strict`, path-scoped cookie (30 days
  **[proposed]**), stored only as a hash. Every refresh rotates it. A refresh token used a second
  time revokes every session of that user (reuse detection).
- One refresh token per device session; logout deletes the current one, "log out everywhere" deletes
  all of them.
- The web app calls refresh on start to restore the session. On a `401` its fetch wrapper refreshes
  once, shared by all requests waiting at that moment, and repeats the request; if the refresh
  fails, it goes to the login screen and keeps the address to come back to.
- Tabs of one browser share the cookie, so they must not refresh at the same moment: the web app
  takes a Web Lock for the refresh, and a tab that waited for it reuses the result. As a second
  guard, the API accepts a rotated token once more for 10 seconds after its rotation and returns the
  same successor; only a reuse after that window counts as theft **[proposed]**.
- Rate limits on register, login, refresh, joining by invite and resetting a password, per client
  address; over the limit the API answers `429` in the error envelope with its own code **[author:
  rate limits in]**, **[proposed: the numbers, left to the builder]**.

## Account page

The person's own data only **[author]**:

- Name; the avatar is the initials on a colour derived from the user id.
- Change password: the current password is required; the other sessions are logged out.
- Language (Ukrainian, English) and theme (system, light, dark), saved on the account and applied on
  every device after login. Before login, the browser's language and the system theme apply, and the
  choice made on the login screen is kept in the browser.
- Log out everywhere.

## Server admin

- The server admin is the account whose email equals the env variable `ADMIN_EMAIL`; no role table
  **[author: env, not the first registered user]**. An empty value means no server admin.
- The admin area (a users page) lists accounts with search, and per account: create a reset link,
  block, unblock. The admin cannot block themself.
- A reset link is one-time and lives 24 hours **[proposed: 24 h]**. The admin copies it and sends it
  by messenger. Opening it shows a form for a new password; saving it logs out every session of that
  account.
- A blocked account cannot log in or refresh; an access token already issued expires on its own.
- The admin sees no workspace data through this area: it is about accounts only.

## Workspaces

- Create: a name; a slug for the address (`/w/<slug>`) is made from the name and can be changed.
  Slugs are unique; Ukrainian names are transliterated **[proposed]**.
- The header switcher lists the person's workspaces and "Create workspace". The last opened
  workspace is remembered on the account and opened after login.
- After registration with no workspace, the person sees "Create your workspace"; a person who came
  by an invite link lands in that workspace instead **[author]**.
- The overview page shows the workspace, its members with roles and, for owner and admin, "Invite".
- The sidebar shows Overview, then Tasks, Planner, Documents and Chat as disabled items marked
  "coming soon", then Members, Settings and Audit log for those whose role allows them **[author]**.
- Delete: owner only, confirmed by typing the workspace name. Transfer ownership: owner only, to a
  current member, who becomes owner while the old owner becomes admin **[proposed]**. Leave: anyone
  except the owner.

### Roles in this milestone

**[author]**

| Action                                   | owner | admin                     | member | guest |
| ---------------------------------------- | ----- | ------------------------- | ------ | ----- |
| See the workspace and its members        | yes   | yes                       | yes    | yes   |
| Create and revoke invite links           | yes   | yes, for member and guest | no     | no    |
| Change a role, remove a member           | yes   | yes, not owner or admins  | no     | no    |
| Rename, change the slug                  | yes   | yes                       | no     | no    |
| Delete the workspace, transfer ownership | yes   | no                        | no     | no    |
| See the workspace audit log              | yes   | yes                       | no     | no    |

Roles an action may give **[proposed]**: an admin gives only member or guest, by invite or by a role
change; the owner gives admin, member or guest. Nobody becomes owner except by a transfer, and a
workspace always has exactly one owner.

The API enforces every row from the membership of the auth context; the web app only hides what a
role cannot do. A workspace the person is not a member of answers `404`. Member and guest differ
from milestone 3 on: a guest sees only the projects they were added to.

## Invite links

- Owner or admin creates a link with a role, an expiry (1, 7 or 30 days, 7 by default) and a number
  of uses (one, or unlimited) **[proposed: the presets]**. An admin can invite only as member or
  guest.
- The token is random, shown once in the link and stored only as a hash. Active links are listed
  with their role, expiry, uses and creator, and can be revoked.
- Opening `/invite/<token>` shows the workspace name and the role. A logged-in person joins with one
  click; a new person registers or logs in first and then joins; an existing member is just taken to
  the workspace. An expired, revoked or used-up link shows a clear page, the same for all three,
  with no workspace details.

## Audit log

**[author: in this milestone]**

- An append-only record: who, what, on which target, when, in which workspace (or none for account
  events). It never stores a password, a token or a link.
- Workspace events: created, renamed, slug changed, deleted, ownership transferred; invite created,
  revoked, used; member role changed, removed, left.
- Account events: password changed, logged out everywhere, reset link created, password reset by
  link, blocked, unblocked.
- Owner and admin see their workspace's events, newest first, paged. The server admin sees the
  account events. Nobody can edit or delete an entry; deleting a workspace keeps its events.

## UI base

- `packages/ui` holds the tokens (colours, spacing, radii, fonts, shadows) for the light and the
  dark theme and the components: button, text field and password field with label, hint and error,
  select, checkbox, dialog, menu, avatar, badge, toast, spinner, empty state **[proposed: the
  set]**. Every component works by keyboard, has an accessible name and keeps contrast in both
  themes.
- The theme is a `data-theme` attribute on the root element; "system" follows
  `prefers-color-scheme`.
- Every visible string goes through i18next; Ukrainian is the fallback language; keys are typed, so
  a missing key fails the typecheck.
- Forms validate with the same zod schemas from `@atrium/shared` that the API uses; a server error
  of a field is shown at that field.

## Testing

- Test-first for every service, guard and component, as the rules say.
- API integration tests on Postgres for the token rotation and reuse detection, invite use limits
  and expiry, role checks and the `404` isolation of a second user.
- Two Playwright scenarios of the design's list arrive here: log in; and register, create a
  workspace, invite, join by the link in a second browser context. They run locally with their own
  script; they join CI once the repo has a remote and CI has run at all **[proposed]**.

## Delivery

Each slice is a Linear milestone (2 to 7) holding small issues, one branch each **[author,
2026-12-05]**, decision `small-issues-one-branch`; it replaced one issue per slice. Each issue gets
its own plan, written when the issue starts, so it builds on what the previous one really left.

## Left to the builder

- The database schema, endpoint names and paths, and the route file layout.
- The rate limit numbers and the token lifetimes marked **[proposed]**.
- The visual design of the components and the shell, within the tokens.
- The slug transliteration and the colour of the initials avatar.
- Two minors left by the review of the repo foundation: a query timeout for the database pool (so
  the health check cannot hang), and the web dev proxy's API port from env instead of a fixed
  `3000`.

## Decisions to record

With the plan, as records in `ai/decisions/`: no email, links instead of letters; the server admin
by `ADMIN_EMAIL`; React Hook Form and i18next; the token lifetimes, cookie attributes and CSRF
defence that decision `own-jwt-auth` leaves to its own record. The design spec's Phases section is
updated to the split of milestones.
