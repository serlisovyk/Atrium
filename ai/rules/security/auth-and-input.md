# Security: auth, secrets, logs and input

## Auth

- Passwords are hashed with argon2; no crypto of our own.
- The access token is short-lived and kept in the web app's memory, never in `localStorage`. The
  refresh token lives in an `httpOnly`, `SameSite=Strict` cookie scoped to the auth routes and is
  stored only as a hash, with rotation and reuse detection (decision `auth-tokens`).
- Login answers the same `401` for an unknown email, a banned account and a wrong password, and
  spends the same time (a dummy hash is verified); the guard answers the same `401` for every bad
  token.
- A password reset link is a random token stored only as a hash, valid 24 hours and once (decision
  `no-email-links-instead`): the use is marked by a conditional update in the transaction that
  changes the password and closes every session; an unknown, expired and used link get the same
  `404`; the token is returned once, when the admin makes the link, and never logged or put in an
  error.
- A password change checks the current password and closes every other session; the access token
  names its session (`sid`, decision `access-token-session-id`).
- A personal access token `atr_…` (decision `personal-access-tokens`) is random, stored only as a
  hash and shown once; REST never accepts it. A password change, a reset and `logout-all` do not
  revoke it: only the user's own revoke or its expiry does. Scopes narrow the role of its user,
  never widen it.
- The sign-in through a provider (decision `oauth-providers`) keeps `state` and the PKCE verifier in
  the cookie `atrium_oauth` (`httpOnly`, `SameSite=Lax`, 10 minutes, cleared by the callback),
  compares `state` in constant time, takes only an email the provider says is verified (GitHub: the
  primary one) and links nothing by email. Its failures are redirects with a code of
  `OAUTH_ERROR_CODE`: no text of the provider reaches a URL or a log, the provider's token is used
  once and not stored.
- An account without a password answers login and every password check as a wrong password, in the
  same time (`PasswordsService`).
- `DELETE /account` checks the current password and deletes the row of the user (decision
  `account-deletion-removes-the-row`). With it go the email, name, password hash, avatar, sessions,
  reset links, personal access tokens, memberships, invites, notifications and their preferences,
  saved items, watches, timers, provider accounts and the workspaces of one. Comments, history, time
  entries, links, attachments, tasks and the audit log stay with an id that names nobody. Access
  tokens issued before are refused through Redis (`deleted-users`), open sockets are closed.
- Registration, login, the two routes of a provider sign-in and the list of providers, refresh, the
  password change, the account deletion and the invite preview and join are rate limited per client
  address, so a password or an invite token cannot be guessed and accounts cannot be mass-created
  without limit (decision `rate-limits-in-redis-fail-open`, `ai/rules/api.md`).

## Secrets

- Secrets come from env variables through `config/` only. They are never committed, hard-coded,
  returned in a response or written to a log; `.env.sample` names the key and describes it, without
  a real value.
- Nothing secret is built into the web bundle: whatever the browser receives is public.
- Tests use their own throwaway values, never a real secret.
- An error of the storage SDK holds the access key id and the signed request: `StorageService`
  passes on the action and the error name only.

## Logs

- Never log a password, a token, a cookie, the `Authorization` header, the body of a request or of a
  response, or a secret from env. Bodies and headers are not serialized at all; the redaction paths
  of the logger (`authorization`, `cookie`, `set-cookie`, `password`, `currentPassword`,
  `newPassword`) are the second wall. The token of an invite or a reset link is cut out of the
  logged path.
- A request line holds the method, the path without its query string, the status, the time, the
  request id, the `userId` and `workspaceId` when there are any. The request id is a UUID: a client
  value that is not one is replaced, so a client cannot write into a log line.
- A `500` is logged with its stack on the server; the client gets only the error envelope
  (`ai/rules/api.md`).
- Logs are technical and general: the request line and the `Logger` calls for errors, Redis and the
  gateway. A service never logs a business action ("project created"); the audit log and the task
  history record those (decision `pino-logger`). The health probe is `debug`, a socket connecting or
  disconnecting is one `debug` line.
- A new kind of data in a log line is added to this list first.

## Input and origin

- A key of the file storage is built by the server only; a client's file name never gets into it
  (decision `s3-file-storage`).
- Input is bounded by its schema (lengths, ranges, page limits), so one request cannot ask for
  unbounded work.
- Every answer of the API carries the `helmet` security headers, set before any other middleware and
  with its default content security policy, `/docs` included; `X-Powered-By` is never sent and
  `Strict-Transport-Security` only in production. `Cross-Origin-Resource-Policy: same-origin` is
  part of that default, so a web app on another origin needs it changed together with CORS.
- One origin (decision `one-origin-behind-a-proxy`): in production the web app and `/api` (Socket.IO
  included) are served from one domain behind a reverse proxy, in development Vite proxies `/api`.
  The API never calls `enableCors`, never answers with a wildcard or a reflected origin, and sends
  no `Access-Control-*` header. Two origins need a new decision first.

## Browser storage

- `localStorage` holds only what the person chose or typed in this browser, never a token or server
  data of others: `atrium.theme`, `atrium.language`, `atrium.sidebar`,
  `atrium.burndown.<workspace>.<project>` and the drafts
  `atrium.draft.<userId>.<taskId>.<comment|description>` (the text of an unsent comment or
  description edit, with the time it was saved) and `atrium.onboarding.<userId>.<workspaceId>` (that
  the person hid the first-steps card; removed on logout) and `atrium.commands.<userId>` (how often
  the person ran each palette command; removed on logout).
- One named exception (decision `recent-tasks-in-local-storage`): `atrium.recent.<userId>` holds
  server data, the workspace, project key, number and title of at most 8 tasks the person opened
  themselves, for the empty search palette; a title may be written by someone else. It is removed on
  logout, and no other server data goes into storage.
- A draft is removed when it is sent or saved or discarded, after 7 days (at app start) and on
  logout (all of them: a shared computer keeps none). The recent tasks go on logout too.
- `sessionStorage` holds only `atrium.reloadedAt`, the time of the one automatic reload after an
  update (this tab only).
- A new cookie or storage key (`localStorage` or `sessionStorage`) is listed here and gets a line on
  the privacy page (`features/privacy/content/`; a test fails when a key of a `*.constants.ts` is
  missing there).

## Dependencies

- CI runs `pnpm audit:deps` (`pnpm audit --prod --audit-level=high`) in its own job on every push: a
  `high` or `critical` advisory in a production dependency fails it, so it is fixed before the
  change merges.
- The fix is an update of the package; for a transitive dependency whose parent pins it, an entry in
  `overrides` of `pnpm-workspace.yaml` (the vulnerable range mapped to a fixed version), dropped
  once the parent no longer pins it.
- An exception is the last resort, for an advisory with no fixed version or one that cannot reach
  Atrium: its GHSA goes under `auditConfig.ignoreGhsas` in `pnpm-workspace.yaml`; the reason and
  when to drop it are written in the plan of the change (as for an override), not as a comment in
  the file; never a blanket ignore or a lower `--audit-level`.

## Code scanning and secrets

- CodeQL analyses the code of `main`, GitHub scans the repository for secrets; the alerts are on the
  Security tab (decision `codeql-and-github-secret-scanning`).
- A real finding is fixed in the code, with a test first; a false one is dismissed on GitHub with a
  reason. No query is switched off and no path is excluded to hide a finding.
- A leaked secret is revoked and replaced first: removing it from the code does not take it back.
- A finding is not copied into a commit, a plan or a log before it is fixed: the repository is
  public. For the same reason a CodeQL run is not repeated with debug logging, which uploads its
  results as an artifact.

## Proposed, not built

Scheduled `pg_dump` backups are proposed in the design spec. A line marked _(proposed)_ above has
the same standing: the plan of the phase that builds it confirms it with the author first.
