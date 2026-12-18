# The prisma-migration skill: from the model to a migration checked on data

**Goal:** MY-733. A schema change is the riskiest step of a task: a merged migration is never
rewritten, and on a database with rows it can fail. `ai/rules/database.md` says what must hold; no
playbook walks the steps in their order (the model, a throwaway database, the generated SQL, a
backfill, the run on an empty and on a seeded database, `prisma generate`, the integration suite).
Docs only: no code, no spec (no observable behavior changes).

**Decisions:** none new. The playbook mechanism is `playbooks-in-ai-skills-wrapped-for-claude-code`;
the schema in migrations is `prisma-orm`.

## Author's answers (task comment, 2026-12-18)

1. A destructive change: expand and backfill in one task, the contract a separate task after the
   merge, so a migration that ran on data never has to be rewritten.
2. The throwaway Postgres runs on its own port, as `ai/rules/testing/manual-api-check.md` says.
3. The manual check: the skill is walked "on paper" over the `comment_mention` migration of MY-594
   (`git diff bc179c75..4f7f1dac`); what it would miss or where it disagrees with the code goes into
   the report. That code is not changed.
4. The merge order of the batch: MY-733, MY-731, MY-732; the shared file is `ai/skills/README.md`.

## Design

- **`ai/skills/prisma-migration.md`**, a recipe in the order of work; each step links to the rule
  that holds it (`ai/rules/database.md`, `ai/rules/architecture/api.md` Data access for the model
  format, `ai/rules/testing/`) and does not restate it:
  1. Plan the shape: a destructive change splits into expand and backfill in this task and the
     contract as a task of its own after the merge; a script backfill is agreed with the author.
  2. The throwaway Postgres and Redis of the manual API check; `migrate deploy` and `demo:seed` on
     the schema before the change, so the new migration meets rows.
  3. The integration spec first, then the model in `prisma/models/`, a mirrored enum of
     `packages/shared`, the fake Prisma.
  4. `prisma migrate dev --create-only --name <what_it_does>`; what to read in the generated SQL
     (a drop, a rename seen as drop and add, `NOT NULL` without a default, a missing index, the
     `ON DELETE`, an enum value used in the migration that adds it); hand-written SQL.
  5. The backfill: SQL in the migration, or a script.
  6. Apply on the seeded database, then on an empty one (`migrate reset` of the throwaway only), the
     seed again; the drift check empty:
     `prisma migrate diff --from-config-datasource --to-schema prisma --exit-code`.
  7. `prisma generate`, the checks of `AGENTS.md`, the integration suite on the throwaway database.
  8. The commit of the migration, the map of models, the demo seed; stop the containers.
  9. The report: the runs, the drift check, the contract task.
- **The wrapper** `.claude/skills/prisma-migration/SKILL.md`: the same `name` and `description`,
  the one-line body. The `description` names the triggers: "change the schema", "add a field",
  "new table", "new enum value", "migration".
- **`ai/skills/README.md`**: one line for the playbook, appended after the existing ones (MY-731
  and MY-732 append theirs after this branch is merged).
- The Prisma 7 commands were checked against the installed CLI (`migrate dev --help`,
  `migrate diff --help`) and its upgrade notes: `migrate dev` no longer runs `generate` or the seed.

## Steps (each is a commit)

1. `docs:` this plan.
2. `docs:` the playbook, its wrapper and the index line.

## Verification

`pnpm format:check`; every relative link in `AGENTS.md`, `CLAUDE.md`, the README files and `ai/`
(not `ai/superpowers/`) resolves; the added prose at most 100 columns, no inline code span broken
across lines, LF, valid UTF-8; the walk of the skill over `git diff bc179c75..4f7f1dac` with the
findings in the report. No server or container: docs only.
