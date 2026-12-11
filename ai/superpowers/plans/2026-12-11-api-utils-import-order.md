# Utilities right after swagger in the import order of the API

**Goal:** MY-623: in `apps/api`, the `./` siblings and the `../` imports of each level put the `utils` role
right after `swagger`, before `config`, `constants` and `types`. Refactoring only: the behavior and the API
contract do not change, so there is no spec.

**Decisions:** `api-import-order-by-role` (the rule and how the roles are matched stay; only the place of
`utils` changes, so a new record supersedes it).

## Author's decision (2026-12-11, final)

The roles go `module`, `controller`, (`generated` for siblings), `gateway`, `service`, `dto`, `decorator`,
`guard`, `filter` / `middleware` / `exception`, `schema`, `swagger`, `utils`, `config`, `constants`, `types`;
every other sibling after them, alphabetically, as before.

## Steps

1. This plan.
2. `style:` move `['utils']` in `API_ROLES` of `eslint.config.js` to right after `['swagger']`, and
   `pnpm lint:fix` over `apps/api` (`src` and `tests`) in the same commit, so `pnpm lint` stays green on every
   commit. Nothing is edited by hand in `apps/api`.
3. `docs:` the order sentence in `ai/rules/style.md`; a new decision record that restates the order rule with
   the new place of `utils`; the old record's `Status` set to `superseded by …`; the index in
   `ai/decisions/README.md` (the new record in "API and data", the old one under "Superseded").

## Verification

- `git diff main --stat -- apps/api` shows only reordered lines: for each file the added and removed lines
  are the same set (checked by sorting both sides).
- The whole suite of `AGENTS.md`. No manual API check: the change moves import lines only.
