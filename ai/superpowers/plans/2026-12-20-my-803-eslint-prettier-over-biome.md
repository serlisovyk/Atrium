# Process: stay on ESLint and Prettier, Biome rejected

**Goal:** MY-803. The author asked whether Biome would be faster and handier than ESLint and
Prettier; after a measurement on a copy of the repo he chose to stay. The rejection is recorded so
that the move is not proposed again without new facts. Docs only, no spec.

## Author's answers (2026-12-20, final)

- Stay on ESLint + Prettier; a full move to Biome and a hybrid are both rejected.

## Decisions of the plan

1. **Decision record** `2026-12-20-eslint-and-prettier-over-biome.md` (~50 lines,
   `ai/rules/docs.md`):
   - Context: what was measured (Biome 2.6.11 on a copy of the repo at `d769d1cc`): speed of full
     and per-commit runs, format differences, a probe file with nine typical mistakes checked by
     both tools, the typed rules of Biome on clean code, the safe fix of `useImportType` on an
     injected class.
   - Decision: ESLint (typescript-eslint `strictTypeChecked`, react-hooks, perfectionist,
     `no-restricted-syntax`) and Prettier stay; Biome is not added, not even as a formatter.
   - Rejected: the full move (four of nine kinds of bugs lost, a Prisma floating promise among them;
     false positives; the DI fix of `nest-decorator-metadata`; markdown frontmatter); the hybrid
     (four tools instead of three for ~0.5 s per commit and ~15 s of CI).
   - When to look again: the typed rules of Biome leave nursery and the same probe passes (Prisma
     promises, overloads), and its markdown keeps frontmatter.
   - Cites `nest-decorator-metadata`, `verify-lints-and-tests-the-change`,
     `api-import-order-utils-after-swagger`, `every-event-through-emit-async`; no check logs.
2. **Index:** one line in `ai/decisions/README.md`, "Project and process".

## Steps

1. This plan and its index line, one commit.
2. `docs:` the decision record and its index line.
3. `pnpm docs:check`, `pnpm verify` once, self-review of the own diff.
