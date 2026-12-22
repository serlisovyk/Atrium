# Playwright: a card moved on the board shows in a second tab

**Goal:** MY-515: a browser scenario for the flow no unit test covers: dnd-kit + API + Socket.IO + a
second browser. Two members of one workspace open one board in two browser contexts; the first drags
a card to another column with the mouse; the second sees it there without a reload; after a reload
of the first it is still there. Test-only change: no app code, no API, so no spec.

**Decisions:** `playwright-in-the-web-app` (the suite, its servers and the throwaway database stay
as they are), `dnd-kit-for-drag-and-drop` (the mouse path is checked in the browser, not in jsdom),
`auth-rate-limits` (the limits that shape the seeding below), `events-invalidate-the-cache` (the
second tab refetches the board on the event, so the card moves with no patch to wait for).

## Already in place

- The e2e config already needs `REDIS_URL` and the API already runs with the Redis adapter (MY-506,
  MY-509), so the environment needs no change.
- `login.e2e.spec.ts` already signs out through «Безпека» (MY-490): nothing to update there.

## Scenario

`board-move.e2e.spec.ts`, one `test`:

1. Seed through the API, no UI: register an owner and a member, the owner creates a workspace, a
   project and a task (it lands in the first open status, «Backlog»), then an invite link the member
   accepts.
2. Each user signs in through the login form in their own browser context (both created like the
   guest in `invite-join`) and opens the project board. A user with a workspace lands in it, so the
   wait is for `/workspaces/<slug>`, not `/`. The first visit to the cold Vite server may reload the
   page once it has optimized a dependency of a lazy route and abort a navigation in flight: the
   navigations retry until they hold (`toPass`) and the scenario gets a longer timeout; still waits
   on state, no pauses.
3. The owner waits for the member in the presence stack («Зараз у проєкті: <name>»): that is the
   observable proof the member's socket joined the project room, so the event cannot be sent before
   it listens. No fixed pause anywhere.
4. The owner drags the card to «To do» with `page.mouse` (down, move in steps past the 5 px
   activation distance, up).
5. The member's board shows the card inside the «To do» column (`expect(...).toBeVisible()` retries)
   and not in «Backlog», with no reload.
6. The owner reloads: the card is still in «To do».

Queries by role and name: columns are `region`s named by the status, the card is the task link.

## Seeding and the rate limits

The register limit is 3 per hour per address, in memory, and one run already spends it: `login`
registers 1 and `invite-join` 2. The API starts anew with every `pnpm test:e2e`, so the counters
never carry over between runs, but the new scenario needs 2 more in the same run. The limit is per
address, so:

- The browser traffic goes through the Vite proxy, which reaches the API at one address. The config
  pins it to the IPv4 loopback (`API_URL` of the web server becomes `http://127.0.0.1:<port>`), so
  it is the same on every machine.
- The seeding of the new scenario calls the API directly at the IPv6 loopback
  (`http://[::1]:<port>`): another address, its own counters (2 registrations, nothing else limited
  that it uses).
- Logins through the form: 1 (`login`) + 2 (new) = 3 of 5 per 15 minutes.

A helper in `e2e/support/` holds the seeding (`seedBoard`), so the spec reads as the flow. No change
to the app, the API limits or CI. Rejected: loosening the limits for tests (decision
`auth-rate-limits` rejects env switches for them); one shared user across scenarios (couples the
scenarios).

## Author's decision (2026-12-11)

The IPv4 proxy and IPv6 seeding split for the registration limit is accepted as temporary: it is
revisited with the proxy-aware limits (`X-Forwarded-For`) or with Playwright in CI.

## Steps

1. This plan.
2. `test:` the scenario and its helper, seen to pass three times in a row (a scenario of an
   existing, working feature cannot fail first; if it fails for a real defect, stop and report, no
   app change).
3. `docs:` the scenario list in `ai/rules/testing.md` stays as is (it already names moving a card);
   `README.md` line about the browser tests lists the new scenario.

## Verification

The whole suite of `AGENTS.md` plus `pnpm test:e2e` three times in a row against throwaway Postgres
and Redis containers; a stability check with the second context slowed (throttled CPU or a delayed
event) is not added: the waits are on state.
