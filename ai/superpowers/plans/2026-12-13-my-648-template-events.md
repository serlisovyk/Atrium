# Task template events

**Goal:** MY-648. Behavior is in `../specs/2026-12-13-my-648-template-events.md`. No new route, no
migration.

**Decisions:** `realtime-events-after-saving`, `events-invalidate-the-cache`; the pattern is the
label events.

## Changes

- `packages/shared`: `SOCKET_EVENT.TASK_TEMPLATE_CREATED / _UPDATED / _DELETED`,
  `taskTemplateEventSchema` and `taskTemplateDeletedEventSchema` (`originId`, `projectId`,
  `template` or `templateId`), their types.
- `apps/api`: the three events in `ProjectEventData`; `TaskTemplatesService` gets `RealtimeService`
  and publishes to the project room after the commit in `create`, `update` and `remove`.
- `apps/web`, `features/projects`: `TASK_TEMPLATE_ROOM_SUBSCRIPTIONS` and a handler in
  `useProjectRealtime` that invalidates `projectTaskTemplates`; the label handler keeps its own
  invalidation (a label change edits the templates too).
- Tests first: the schemas; an integration spec per event (room, payload, origin, another project
  and the workspace room get nothing, a refused write sends nothing); the web hook (another tab
  refreshes the section and the dialog list, own echo and another project do not) and the dialog
  falling back to «Без шаблону» keeping the typed values.
- Docs: the line on templates in `README.md` (events), `ai/map/web/features/projects.md`.
