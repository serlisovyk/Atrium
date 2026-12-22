# API: narrow the public methods of RealtimeService

**Goal:** MY-744. `RealtimeService` exposes `toWorkspace` and `toProject`; only the timer listener
sends through `toProject`, and it can send a project event without a typed shape. After the change
the service is called from outside through `toUser`, `publishToWorkspace`, `publishToProject`,
`publishResync`, `revoke*` and `disconnectUser` only. No behavior change, no spec.

## Author's answers (2026-12-20, final)

- The timer event goes through `publishToProject` with `originId`; `toProject` and `toWorkspace`
  become `private`.

## Findings

- The only outside user of `toProject` is the stop-by-server branch of `TaskTimerListener`: it sends
  `time-entry:created` with `originId: null` (an archive or a delete stops the timers of other
  people; the tab of the admin must not skip an entry that is not its own). The event is already in
  `ProjectEventData`; the stop on request already goes through `publishToProject`.
- `publishToProject` takes `originId` from the request (`getTabId()`). An archive by an admin runs
  the listeners inside that request, so a plain `publishToProject` would tag the entry with the
  admin's tab and the web (`use-socket-events`, skips `originId === TAB_ID`) would drop it in that
  tab. So the method gets an optional fourth parameter `originId`, default `getTabId()`; the server
  stop passes `null`.
- `TIMER_STARTED` and `TIMER_STOPPED` go to the user room (`toUser`), carry no `originId`, and every
  tab of the person gets them, the starting one included. Unchanged.

## Decisions of the plan

1. `toWorkspace` and `toProject` are `private`;
   `publishToProject(projectId, event, data, originId = getTabId())`, the payload is
   `{ ...data, originId }`.
2. `TaskTimerListener` calls `publishToProject(..., null)` for the stop by the server; the stop on
   request keeps the default.
3. Tests: a new unit spec of the service (the room, the payload with `originId`, the override, the
   public surface); the listener spec and the e2e specs expect `publishToProject`; the integration
   suite delivers through `publishToWorkspace` / `publishToProject` with real events.

## Steps

1. This plan and its index line, one commit.
2. Tests first (seen failing), then the code, one `refactor:` commit.
3. A `docs:` commit for the decision record line that names `toWorkspace` and `toProject`, if
   needed.
4. Integration suite, a socket check by hand with curl and a second client, `pnpm verify`,
   self-review.
