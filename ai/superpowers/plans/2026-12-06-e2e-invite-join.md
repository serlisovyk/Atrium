# Invite and join scenario

**Goal:** MY-426: the second Playwright scenario of `apps/web/e2e/`: an owner registers, creates a
workspace and an invite link in the browser; a second person, in a second browser context, opens the
link, registers by it and lands in the workspace with the role of the link. No spec: no behavior
changes. Decision `playwright-in-the-web-app` shapes it; the invite page is
`2026-12-06-web-invite-page.md`.

## Choices made in this plan

- **One file per flow:** `e2e/invite-join.e2e.spec.ts`, next to `login.e2e.spec.ts`, same config,
  same script `test:e2e`.
- **The owner goes through the UI** (register, create the workspace, invite dialog), as the issue
  asks: the flow is the point. Only the first scenario's login is already covered, so registering
  through the form is not repeated elsewhere.
- **The second person is a second context** (`browser.newContext()` with the same `baseURL` and
  `locale`), so the two sessions never share a cookie. The link is read from the dialog's read-only
  field, the only place the token is shown.
- **The role is the default `member`:** the dialog's defaults are enough to prove the role of the
  link reaches the new member; the choice of roles is covered by the unit specs.
- **Unique emails per run** (`randomUUID`), nothing is cleaned up, as in the first scenario.
- **Locators by role and label, in Ukrainian** (`locale: 'uk-UA'`): after login the app switches to
  the account's language, `uk` by default, so the English locators of the login scenario already
  fail on `main`. The config moves to `uk-UA` and the login scenario to Ukrainian locators, in a
  `fix:` commit of its own. If a locator needs an accessible name the app lacks, the app changes in
  its own task.

## Tasks

1. **Docs.** This plan and its index line (`docs:`).
2. **The locale.** `locale: 'uk-UA'` in the config, Ukrainian locators in `login.e2e.spec.ts`
   (`fix:`).
3. **The scenario.** `e2e/invite-join.e2e.spec.ts`; run it twice on a fresh database together with
   the login scenario; README: the e2e section names both scenarios (`test:`/`docs:` in one commit).

## Verification

The checks of `AGENTS.md`, plus `test:e2e` on a throwaway container, twice on a clean database.
