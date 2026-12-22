# Affected integration specs on a branch: `test:integration:affected`

**Goal:** MY-796. The full integration suite takes about 6.5 minutes (75 files, one at a time), and
an API task that touches one module runs all of it. A branch runs only the specs its diff can
affect; the full suite stays on `main` after the merge and in CI. No spec: no behavior of the
product changes, no decision record applies.

## Author's answers (2026-12-19, final)

- **Full suite** when a changed file is under `apps/api/src/common/`, `src/shared/`, `src/app.*`,
  `src/main.ts`, `apps/api/prisma/`, `apps/api/tests/support/`, or is `apps/api/vitest.config.mts`,
  `apps/api/package.json`, anything under `packages/shared/src/`, or `pnpm-lock.yaml`.
- **Mapping:** `src/modules/<group>/<feature>/…` selects `tests/integration/<group>/<feature>` (a
  folder or `<feature>.integration.spec.ts`) plus the matching
  `tests/integration/platform/realtime-events/` specs. A file directly in a group
  (`<group>.module.ts`, `index.ts`, a guard) selects every spec of the group. A changed integration
  spec selects itself.
- **Inputs:** the committed diff against the merge base with `main`, the staged, unstaged and
  untracked files. A deleted file is not passed to vitest; a rename counts by both paths
  (`--no-renames`).
- **Shape:** a pure function with its test, test first; the script only collects files from git and
  runs vitest. No new dependency. Nothing affected: the script says so and exits 0.

## Decisions of the plan

1. **Place:** `scripts/api-affected/`, plain JS with a spec, the way `scripts/docs-check/` is built;
   the root `vitest.config.js` already runs `scripts/**/*.spec.js` in `pnpm test`, so the test needs
   no database. The package script is `test:integration:affected` in `apps/api` and runs the entry
   from there.
2. **Pure function** `selectSpecs(changedFiles, allSpecs)` (`api-affected.utils.js`): paths relative
   to the repo root in, `ALL_SPECS` or a sorted list of specs out; the entry lists the specs from
   disk, so a deleted spec is never returned.
3. **Realtime events by feature name:** the event specs are named in the singular (`label`,
   `task-template`, `timer`). A spec `N` of `realtime-events/` matches a feature `F` with the plural
   cut (`ies` to `y`, a final `s` dropped: `stem`) when `N` equals `stem`, starts with `stem-`, or
   `stem` ends with `-N` (`task-timers` selects `timer`, `sample-project` selects `project`). A
   change of `platform/realtime` selects all of `realtime-events/`.
4. **A feature without a spec of its own** (`identity/sessions`, `workspaces/access`) selects the
   whole group: "when in doubt, the full set", cheap for a group. `src/scripts/` selects
   `tests/integration/scripts/`.
5. **Not mapped, ignored:** web, docs, `tests/unit`, `tests/e2e`: `pnpm test` runs them.
6. **Docs** (`docs:` commit): `ai/workflow.md` (a branch runs the affected specs, `main` after the
   merge and CI the full suite), `ai/rules/testing/tdd-and-kinds.md`, `ai/skills/merge.md`,
   `apps/api/README.md`, `ai/prompts/task.md`, `ai/map.md` (the new folder). Edits in files shared
   with MY-794 stay small.

## Steps

1. `api-affected.spec.js` with the cases below, seen failing; then the function and the constants,
   committed together (`feat:`). The git collection and the run (`api-affected.js`) and the package
   script come in the same commit.
2. Docs commit.

Cases: each full-suite path (and a nearby path that is not: `src/common-x`), a module of a group, a
feature with a folder and with a single file, the realtime match (`labels`, `task-templates`,
`task-timers`, `tasks`), a group file, a feature without a spec, a changed spec, a deleted spec
(absent from `allSpecs`), a rename (both paths), web and docs files only (empty list), a Windows
separator.

## Verification

Own throwaway Postgres `atrium-pg-796` (host port 15740) and Redis `atrium-redis-796` (16740), both
removed at the end (`ai/rules/testing/manual-api-check.md`). The script on real cases: a change only
in `src/modules/tracker/labels` (the labels and `label` realtime specs, with the duration), a change
in `src/common/` (the full suite), nothing affected (exit 0). The full integration suite once,
green. Then the chain of `AGENTS.md`, once, last.
