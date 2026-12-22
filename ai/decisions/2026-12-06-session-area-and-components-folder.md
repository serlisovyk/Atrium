# `shared/session` apart from `shared/api`, components in `components/`

Date: 2026-12-06 · Status: accepted

## Context

`shared/api` held three things: the HTTP transport, the session (the token store, its hook, the
session query key) and error parsing. Components lay at the root of a feature or an area among
`hooks/`, `types/` and services, and every feature schema had a folder of its own for a few lines.

## Decision

- `shared/api` is the transport only: the axios instance, `BaseService`, the refresh,
  `parseApiError`. The session is its own area, `shared/session`: `useAuthStore`, `useAccessToken`,
  `SESSION_QUERY_KEY`. The one dependency is `api` → `session`; `session` imports nothing from
  `api`, and the refresh stays in `api` because it calls its own client. This restates where the
  store of `axios-instance-and-shared-refresh` lives; the rest of that record holds.
- Components sit in `components/` everywhere there are role folders: every feature, `app/layout/`
  and the `shared/forms` area; `hooks/`, `constants/`, `types/` and `utils/` stay beside it.
  `pages/` and `app/providers/` hold only components, so they stay flat.
- The schemas of a web feature are one file, `schemas/<feature>.schemas.ts`, with its spec.

## Consequences

- A reader finds the session without opening the transport, and a component folder lists components
  only.
- A feature's `index` re-exports from `components/`; a sibling component is imported by its folder.
- Rejected: leaving the store in `api` (two reasons to change in one area); a folder per schema (a
  folder, an index and a suffix for a few lines).
