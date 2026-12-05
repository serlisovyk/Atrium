# Playwright lives in the web app and starts its own servers

Date: 2026-12-05 · Status: accepted

## Context

Login crosses the API, the cookie, the router and the session restore: only a browser proves it. The
suite has to run on a developer's machine without touching the dev server or database running there, and
`pnpm test` has to stay free of a browser, a database and Docker.

## Decision

- The Playwright config and scenarios live in `apps/web/e2e/`, with their own script `test:e2e`; no
  new package.
- The config starts the API (migrated, built) and the web dev server itself, on ports of its own, and
  never reuses a running server. The database is whatever `DATABASE_URL` of the shell points at: a
  throwaway container, named in the README.
- The scenario creates its user through the API with a unique email; nothing is cleaned up, the
  container is thrown away.
- The suite is not part of `pnpm test` and not in CI until the repo has a remote and a runner.

## Consequences

- `pnpm build` and a database come first; a missing env variable stops the run with its name.
- The Playwright version is pinned to a minor (`~`) because the minor sets the Chromium revision.
- Rejected: an `apps/e2e` package (outside the scope rules for one folder of tests); a `globalSetup`
  that migrates (servers start before it); reusing the dev servers (a run would write to dev data).
