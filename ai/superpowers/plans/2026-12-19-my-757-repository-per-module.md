# One repository per module

**Goal:** MY-757. Each API module has one repository named after the module; the join tables and the
foreign read that live in tiny repositories move to their owner's. Decision
`repository-per-module-and-method-names-by-layer`. Behavior does not change, so there is no spec.

## What changes

| Today                                          | After                                                                    |
| ---------------------------------------------- | ------------------------------------------------------------------------ |
| `audit/audit-events.repository.ts`             | `audit/audit.repository.ts`, `AuditRepository`                           |
| `password-reset/password-reset-links.…`        | `password-reset/password-reset.repository.ts`, `PasswordResetRepository` |
| `sessions/refresh-tokens.repository.ts`        | `sessions/sessions.repository.ts`, `SessionsRepository`                  |
| `members/memberships.repository.ts`            | `members/members.repository.ts`, `MembersRepository`                     |
| `tasks/history/task-events.repository.ts`      | `tasks/history/task-history.repository.ts`, `TaskHistoryRepository`      |
| `labels/task-labels.repository.ts`             | methods move into `LabelsRepository`; file removed                       |
| `task-templates/task-template-labels.…`        | method moves into `TaskTemplatesRepository`; file removed                |
| `saved/saved-targets.repository.ts`            | method moves into `SavedRepository`; file removed                        |
| `projects/guests/project-guests.repository.ts` | methods move into `ProjectsRepository`; file removed                     |

The leaf repositories (`workspace-access`, `project-access`, `task-cascade`, `task-purge`, `search`)
stay.

## Design

1. **Renames** (`git mv`, so history follows): file, class, the module's `providers`, the importers,
   and the injected field (`auditEventsRepository` → `auditRepository`, and so on). Method names
   stay: they belong to the task about method names of this stage, which renames them in the files
   this one has already renamed.
2. **Merges.** The methods move as they are (no rewrite, same `where`, same order of calls); the
   owner repository gains the `taskLabel` / `taskTemplateLabel` queries and, in `SavedRepository`,
   the read of an active task (`ACTIVE_TASK` stays imported from `@modules/tracker/tasks/active`, as
   in the file it leaves). The service that injected two repositories injects one; the module's
   `providers` lose the small one. No method name collides.
3. **Tests.** The specs that name or provide a renamed class use the new one (`password-reset`,
   `sessions`, `labels`, `members`, `task-history`, `task-cascade` services);
   `refresh-tokens.repository.spec.ts` becomes `sessions.repository.spec.ts` with the class renamed.
   No new spec: no behavior is added.
4. **Docs** (the last `docs:` commit): `ai/map/api/models.md` (owners by module; `task-purge` added
   as a leaf), `ai/map/api/folders/*` (the repository names in the folder tables).
   `ai/skills/api-repository.md` and `ai/skills/self-review.md` already say it (MY-755); the
   decision stays «accepted (not implemented)» until the method names land.

## Commits

One `refactor:` commit per renamed or merged repository (nine, tests green after each; the specs
ride with their class), then `docs:`.

## Decision (author, 2026-12-19)

`ProjectsModule` provided two repositories, `ProjectsRepository` and `ProjectGuestsRepository`.
Variant A: the guests repository (model `projectGuest`) merges into `ProjectsRepository`, one
repository per Nest module. The guests controller and service stay in `tracker/projects/guests/`; it
is the ninth step, a `refactor:` commit of its own.

## Verification

The six checks of `AGENTS.md`, the API integration suite on own containers, and the endpoints of the
touched modules by hand (audit list, login, refresh, logout, password reset, members, project
members, task history, labels and task labels, task templates, saved), error cases included.
