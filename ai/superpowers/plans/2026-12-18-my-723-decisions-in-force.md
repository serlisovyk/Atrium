# Only the records in force in `ai/decisions/`

**Goal:** MY-723. `ai/decisions/` holds only records in force: a record that a newer one replaced as
a whole is deleted (git keeps it), so an agent does not spend context on what no longer holds. No
product behavior changes, so there is no spec.

**Decisions:** one new record, `2026-12-18-only-decisions-in-force.md` (a convention chosen where an
obvious alternative existed: keeping a Superseded group).

## Author's answers (issue)

1. Replaced records are deleted, history stays in git (2026-12-16).
2. The executor decides whole or partial replacement; the report lists every deleted and every
   partly superseded record with the reason (2026-12-18).
3. `prisma-orm` says "no repository layer", which the repository records contradict: it becomes
   `partly superseded by` the in-force repository record in this task (2026-12-18).
4. Statuses after this task: `accepted`, `accepted (not implemented)`,
   `partly superseded by <file>`.

## Choices of this plan (not in the issue, stated for review)

- **All 14 records with `superseded by` are replaced whole and deleted.** Each successor restates
  what stays in force (checked record by record); where it only pointed at the old one ("everything
  else stays"), its text is completed or the pointer dropped.
- **`prisma-orm` points at `repository-per-model-access-leaf`**, not at `repository-per-model`: the
  latter is itself replaced and deleted here, and the former restates the whole repository rule.
- **A record that named a deleted one** (successors, `audit-event-details`, `audit-search-by-ilike`,
  `notifications-through-a-queue`) loses the name: it says "the earlier record" or names the record
  in force. Outside `ai/decisions/`: `ai/rules/api.md`, `ai/rules/react/server-state.md`.
- **`ai/superpowers/` is history and is not edited**, even where it names a deleted record.

## Steps (each is a commit)

1. `docs:` this plan.
2. `docs:` delete the 14 records, drop their names from the records and rules that cite them, mark
   `prisma-orm`.
3. `docs:` the decisions `README.md` (statuses, "Changing a decision", index without the Superseded
   group) and the new record with its index line.

## Verification

`pnpm format:check`; every relative link in `AGENTS.md`, `CLAUDE.md`, `README.md` and `ai/` (except
`ai/superpowers/`) resolves; `git grep` finds no deleted record name outside `ai/superpowers/`; no
`superseded by` status without `partly`.
