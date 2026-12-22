# Limits on the small lists of a project

**Goal:** MY-738. The spec is `ai/superpowers/specs/2026-12-19-my-738-api-project-list-limits.md`.
Author's decisions (2026-12-19): labels 100, statuses 50, sprints 200, task templates 100, guests 50
per project; sprints count all of them, completed included; over the limit is `409` with its own
code and web texts in `uk` and `en`. No open question, no decision record is reversed
(`ai/rules/database.md`: a set the API caps on write is the allowed exception).

## One code per resource

Not one shared `LIST_LIMIT`: the web shows a text that names the list, and the existing
`TASK_LINKS_LIMIT` is the pattern (`ConflictException` with `message` and `code`, a
`FORM_ERROR_KIND`, one i18n key). Five codes join `ERROR_CODE`: `LABELS_LIMIT`, `STATUSES_LIMIT`,
`SPRINTS_LIMIT`, `TASK_TEMPLATES_LIMIT`, `PROJECT_GUESTS_LIMIT`. Constants sit in the shared folder
of their resource, next to its other limits.

## Changes

1. **Shared**: the five constants and codes; a spec of nothing new (constants only), exported from
   the index.
2. **API**, resource by resource, test first (e2e on the fake Prisma: fill to the limit minus one →
   `201`; at the limit → `409` with the code and no row added; rows of another project do not count;
   the existing `404`/`401`/`403` cases stay). Each owning repository gets a `count…OfProject`
   method (data speaks), the service an `assertUnderLimit` that throws `ConflictException`; the
   guests use `ProjectsRepository`, which already owns `insertGuest`. Sprints: the count is every
   sprint of the project. The check runs after access and before the insert (inside the transaction
   where one exists: sprints, so two requests cannot both pass).
3. **Web**: `FORM_ERROR_KIND` entries, `toFormErrorKind` cases, texts in `uk` and `en`, specs first.
4. **Docs**: the list of codes in `ai/rules/api.md`; `ai/map` lines where they name the limits.

## Verification

The checks of `AGENTS.md`; the integration suite on a throwaway Postgres; curl of every create at
the limit minus one, at the limit, over it, and a foreign project; the browser at desktop and 390
px, keyboard and mouse, both schemes, for the 409 text of labels and statuses.
