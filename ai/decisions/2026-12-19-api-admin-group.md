# The server admin area of the API is one group, `admin`

Date: 2026-12-19 · Status: accepted

## Context

The power over the server lay in three places: the accounts in `identity/admin`, the background jobs
in a root module `jobs`, and the guard of the server admin inside the accounts. Both listed
`@ServerAdmin()` routes under `/admin`, both carried the swagger tag `Admin` and each repeated its
own text for "not the admin" (`404`). Stage 49 adds an overview, the state of the services, storage
and backups to the same area. Nothing of it is a sign-in or an account of a user: it is power over
the server.

## Decision

- `modules/admin/` is a group with `accounts/` (list, audit, ban, unban, reset link) and `jobs/`
  (schedulers, a manual run); a new part of the server admin is a folder there.
- The group root holds what the parts share: `server-admin.guard.ts`, `server-admin.decorator.ts`
  and `admin.constants.ts` (the `404` message, the tag `Admin`, the one text of "not the admin" that
  a feature extends with its own sentence).
- `AdminModule` (`admin.module.ts`) lists the parts. `admin/index.ts` exports `AdminModule`,
  `ServerAdmin` and the console helper of `admin:reset-link`: unlike the groups of
  `api-domain-groups` it has an index, because only `AppModule` and the console script import it and
  no other group does, so it opens no import cycle.
- Inside the group a part reaches the guard by a relative path, never through the index.

## Consequences

- `IdentityModule` is accounts and sign-in only; `jobs/` is no longer a root module.
- Rejected: leaving the jobs at the root (a second guard consumer outside the area); a flat
  `modules/admin/` with no parts (the stage 49 endpoints would pile into one module).
