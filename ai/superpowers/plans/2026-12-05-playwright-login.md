# Playwright Login Scenario Plan

**Goal:** MY-413: the first Playwright scenario, login, runs against a real API, a real database and
the real web app: sign in through the UI, reload, still signed in, log out, back at the login
screen.

**No spec:** nothing observable changes; the scenario only checks behavior that already exists.
Decisions: `route-guards-in-the-router`, `auth-tokens`, `auth-rate-limits`,
`tests-commit-with-code`; the new one is `playwright-in-the-web-app`, written with this plan.

## Approach

- **Where it lives: `apps/web/e2e/`, not a package of its own.** A new package is outside what
  `ai/rules/scope.md` allows; the scenarios drive the web app, so the web app owns them. The config,
  the scenarios and a small `tsconfig.json` (Node types, kept away from browser code) sit in that
  folder, outside `src`, so Vitest never sees them. `@playwright/test` is a devDependency of
  `@atrium/web`; `@types/node` moves into the catalog, now that two packages use it.
- **Version and browser.** `@playwright/test` `~1.61.0`: its Chromium is revision 1228, the one
  already in the local cache, so nothing is downloaded. Tilde, because a minor moves the revision.
  The browsers are installed by the author once (`playwright install chromium`), never by a script
  here.
- **Scripts.** `test:e2e` in `apps/web` (`playwright test -c e2e`) and in the root
  (`pnpm --filter @atrium/web test:e2e`). `pnpm test` is `pnpm -r test`, which does not run it; CI
  does not either (the repo has no remote; the spec says CI comes with it).
- **Servers are the config's `webServer`**, started on their own ports (`E2E_API_PORT`,
  `E2E_WEB_PORT`), `reuseExistingServer: false`, so a run never talks to a server that was already
  up:
  - the API: `prisma migrate deploy`, then `start` of the built API (so `pnpm build` goes first, as
    for the tests); `DATABASE_URL` and `JWT_ACCESS_SECRET` come from the shell and are required: the
    config throws a message that names the missing one. Migrations run in that command, not in a
    `globalSetup`, because Playwright starts the servers before it runs a global setup.
  - the web app: the Vite dev server with `API_URL` pointing at that API.
- **The database is a throwaway one the caller points at** (README: a Docker container). The run
  migrates it and registers a user with a unique email; it never cleans up, the container is
  removed.
- **The scenario** (`login.e2e.spec.ts`): the user is created by `POST /api/v1/auth/register`
  through the web origin; the page opens `/login`, the form is filled, the overview opens with the
  user's name in the menu; a reload keeps it (the refresh cookie restores the session); the user
  menu logs out and the login screen is back, and opening `/` redirects to it. The browser locale is
  `en-US`, so texts are English. Queries are by role and label.
- **Rate limits.** The API is a fresh process per run, so its in-memory counters start at zero; one
  run makes one registration, one login and a few refreshes. No retries (`retries: 0`) so a failure
  is not hidden or repeated against the limits.
- **Git and lint.** `test-results/` and `playwright-report/` are git-ignored, Prettier-ignored and
  ignored by ESLint's globs the same way `dist` is.

## Layout

- `apps/web/e2e/`: `playwright.config.ts`, `tsconfig.json`, `login.e2e.spec.ts`.
- `apps/web/package.json`: `test:e2e`, `typecheck` also checks `e2e/`, the devDependencies.
- Root `package.json`: `test:e2e`; `pnpm-workspace.yaml`: `@types/node` in the catalog.
- Docs: `README.md` (how to run it), `ai/map.md`, `ai/rules/testing.md` (the Browser row),
  `ai/decisions/` (the record and its index line), the plans index.

## Tasks

1. **Docs.** This plan, the decision record, the index lines (`docs:`).
2. **The scenario.** `@playwright/test`, the config, the scenario, scripts, ignores, `@types/node`
   in the catalog (`feat:`): the scenario is written first and seen red (a wrong heading), then
   green.
3. **Docs.** `README.md`, `ai/map.md`, `ai/rules/testing.md` (`docs:`).

## Verification

The checks of `AGENTS.md`, then `test:e2e` on a throwaway Postgres container (own port) with a clean
database, twice: once with a deliberately wrong assertion (red), once as committed (green).
