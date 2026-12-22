# Internal events: projects, guests, members, workspaces and the rest of the tracker

**Goal:** MY-575. Observable behavior does not change, so there is no spec: the socket events, their
names, payloads and order, the responses and the error codes stay as they are. `apps/api` only; the
web app is not touched. The bus, the conventions and the listener module come from MY-574 (decision:
internal events through `@nestjs/event-emitter`; the rule "Internal events" in
`ai/rules/architecture/api.md`).

**Decisions:** `realtime-events-after-saving`, `transactions-through-run-transaction`,
`model-owner-services`, and the internal events record above.

## Author's answers (issue, 2026-12-15)

- Scope: projects, project guests, members, workspaces, labels, sprints, task templates and task
  timers.
- An event that revokes access is sent with `await emitAsync`: project deleted, guest removed,
  member removed or left, a role change (it resyncs the projects it touched, and a change to a guest
  revokes the workspace rooms), workspace deleted. The access is gone before the response, as now.
  Every other event (project created, updated, archived and restored, labels, sprints, task
  templates, timers) is a synchronous `emit` after the commit.
- ESLint `no-restricted-imports`: `RealtimeService` and `@modules/realtime` are not imported outside
  `modules/realtime/`. The root module importing the listeners module is the one allowed exception,
  configured narrowly.
- Socket.IO event names and payloads do not change.
- (Added after the first review.) The three `identity` services that call `disconnectUser` (a
  password change, a reset, a ban, and log out everywhere) get an event in this task: «событие в
  этой задаче»; no exception stays in the import rule.

## Choices made in this plan

- **Names** (`*_BUS_EVENT` in the source module's `*.constants.ts`, payloads in `*.types.ts`, both
  through `index.ts`): `project.created|updated|archived|restored|deleted`, `project.guest-removed`,
  `member.role-changed|removed`, `workspace.deleted`, `label.created|updated|deleted`,
  `sprint.created|updated|deleted`, `task-template.created|updated|deleted`,
  `timer.started|stopped|discarded`.
- **Payloads carry what the listener needs, never a query:** the workspace id, the presented entity,
  the ids to resync (`resyncProjectIds`), the people and projects to revoke (`userIds`,
  `projectIds`: the service reads them before it emits, as it did before it called
  `RealtimeService`), counts that decide a resync (`taskCount`, `movedCount`).
- **Leaving and removing are one event:** `member.removed` carries `actorId`; the listener revokes
  in both cases, and the notifications will tell the two apart by `actorId === userId`.
- **A role change is one event** with `isAccessRevoked` (the member became a guest) beside the ids
  to resync and revoke, so the resync goes before the revocation, as before.
- **Timers:** `timer.stopped` carries `source` (`request` or `server`), so the listener keeps the
  difference between the `time-entry:created` with the tab id and the one without it;
  `timer.discarded` is the entry-less stop of a deleted project. `publishDiscarded` becomes
  `announceDiscarded`.
- **Listeners** `project`, `project-guest`, `member`, `workspace`, `label`, `sprint`,
  `task-template`, `task-timer` join `RealtimeListenersModule`; the modules that emitted lose
  `RealtimeModule`.
- **Ending sessions:** `SessionsService` (`identity/sessions`) owns session revocation, so
  `SESSION_BUS_EVENT.ENDED` (`session.ended`, payload `{ userId }`) lives there, and
  `announceEnded(userId)` awaits `emitAsync` after the commit (it cuts sockets, so the response
  waits). The four callers use it instead of `RealtimeService`; a `SessionListener` calls
  `disconnectUser`.
- **The import rule** lands after the last service stops calling `RealtimeService`, with
  `modules/realtime` and the root module as the only exemptions.
- **Tests:** an e2e test per area spies on `EventEmitter2` and checks the event and payload after a
  success and no event after a failure inside the transaction; a unit test per listener maps an
  event to the `RealtimeService` calls; the service unit tests that gave `RealtimeService` an empty
  stub give `EventEmitter2` instead. The existing realtime unit, e2e and integration tests pass
  unchanged.
- **Docs:** the maps (listeners, event files), the "Internal events" rule (drop the sentence that
  lists the services still calling `RealtimeService`, add the import rule), this plan's index line.

## Tasks (commits)

1. `docs:` this plan.
2. `feat:` task timers through events; the listener (projects call `announceDiscarded`). It goes
   first because the projects, guests and members call the timer service.
3. `feat:` projects, project guests, members and workspaces through events; their listeners.
4. `feat:` labels, sprints and task templates through events; their listeners.
5. `feat:` the end of sessions (a password change, a reset, a ban, log out everywhere) through an
   event.
6. `build:` the ESLint import rule for `RealtimeService`.
7. `docs:` the maps and the rules.

Every code commit builds and passes the unit and e2e tests.

## Verification

The six checks of `AGENTS.md`, the API integration suite on a throwaway Postgres and Redis, and by
hand against the built API: two Socket.IO clients check that project, guest, member, workspace,
label, sprint, template and timer changes arrive as before and that a removed member loses the rooms
at once; curl the error cases (validation, 401, 404, a foreign workspace); a second browser tab sees
a new project without a reload and a removed member's tab loses access.
