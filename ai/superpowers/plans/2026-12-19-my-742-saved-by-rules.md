# Saved items: `features/saved` brought to the rules

**Goal:** MY-742. `features/saved` is the sample of `ai/skills/web-feature.md` and differs from the
rules in four places. Behavior of the screens does not change. Decisions of the author (2026-12-19):
the hooks only return `isError`, the toast keeps showing the error; the help gets its own section
`saved`. Out of scope: pagination of `GET /saved` (MY-739). No decision record applies
(`hooks-return-ispending`, `query-client-defaults` are followed).

## Changes

1. **Service spec** (`saved-service/saved.service.spec.ts`): a non-2xx answer is rejected by every
   method.
2. **Queries spec** (`queries/saved.queries.spec.tsx`, new): `useSavedQuery` reads the list;
   `useSaveTaskMutation` and `useSaveProjectMutation` patch the `projectTasks`, `project`,
   `projects` and `saved` caches before the server answers and restore them when it refuses.
3. **`isError`**: `useSaveTaskMutation` and `useSaveProjectMutation` return `isError`,
   `useSetTaskSaved` and `useSetProjectSaved` pass it on; a spec of the hook. The screens do not
   read it.
4. **Help**: `HELP_SECTION_ID.SAVED`, an entry of `HELP_SECTIONS`, `help.sections.saved` and
   `help.cards.saved` in `uk` and `en`, `content/{uk,en}/saved.md` (the star, the «Збережене» page,
   «Обране» in the sidebar). The existing specs of `HELP_SECTIONS` cover the registry; the
   page-level help specs are checked for a hard-coded list of sections.
5. **Docs** (`docs:` commit): a line in `ai/map/web/features/shell.md`, the section named in the
   help rows of the map if one lists the sections, and `ai/skills/web-feature.md` if its text no
   longer matches.

## Order and tests

Test first and red: the service and queries specs (the `isError` assertions fail before the hook
returns it), then the help registry spec fails with the new id before the section exists. Commits:
`refactor:` queries and hooks with their specs, `feat:` help section, `docs:` last. Each builds and
passes `pnpm test`.

## Verification

The checks of `AGENTS.md`; the browser: the help section and `/saved` at desktop and 390 px,
keyboard and mouse, both schemes.
