# Fractional ranks

**Goal:** MY-496: own fractional indexes in `packages/shared`, so statuses, tasks and board cards
can be reordered without rewriting the positions of their neighbours. Pure functions, no table, no
endpoint.

**Spec:** none. No observable behavior changes; the tests pin the functions.

**Decisions:** a new record, `2026-12-07-own-fractional-ranks.md` (why own code, why not a library,
why not integer positions, the `COLLATE "C"` rule). The phase spec (`2026-12-07-tasks-design.md`,
"Drag-and-drop") already fixes "own fractional index strings, written test-first".

## Author's answers (final)

- Alphabet base-62, `0-9A-Za-z` in ASCII order; functions `rankBetween(before, after)` and
  `initialRanks(n)`.
- The rank column in Postgres uses `COLLATE "C"` (byte order, the same as comparing strings in JS).
  This task has no table: the rule lives in the decision record and here, and the statuses and tasks
  issues apply it in their migrations.

## Model

A rank is a non-empty string of alphabet characters, read as the fraction `0.d1d2d3...` in base 62.
The last character is never `0`: a trailing zero changes nothing in the value, so the form without
it is the only one, and every rank has a free value below and above it. Ranks compare as plain
strings (`a < b`), which is the order of the fractions.

## Functions

- `rankBetween(before: string | null, after: string | null): string`. `null` means "no neighbour":
  `(null, null)` is an empty list, `(null, x)` the start, `(x, null)` the end. The result is
  strictly between the two. Throws on an invalid rank (a character outside the alphabet, empty, a
  trailing `0`) and on `before >= after`.
  - Both neighbours: the midpoint of the two fractions, digit by digit (shared prefix kept, then the
    middle digit; when the digits are adjacent, a digit is appended).
  - End (`after` is `null`): the first digit of `before` plus one, so appends to the end add a
    character only every ~60 inserts; after `z` the `z` is kept and the rest is stepped the same
    way.
  - Start (`before` is `null`): the first digit of `after` minus one while it is above `1`; below
    that, the midpoint (after `0`, the `0` is kept and the rest is stepped the same way).
- `initialRanks(n: number): string[]`: `n` strictly increasing ranks, evenly spread over the
  shortest length `L` where `62^L > n` (rank `i` is `floor((i + 1) * 62^L / (n + 1))` in base 62,
  trailing zeros dropped), so later inserts between neighbours stay short. `n = 0` is `[]`; a
  negative or non-integer `n` throws. Used for the first order and for rebalancing.

## Layout

`packages/shared/src/ranks/`, the topic folders of `slugs`: `constants/rank.constants.ts`
(`RANK_ALPHABET`, `RANK_BASE`, `RANK_PATTERN`), `utils/rank-between/` and `utils/initial-ranks/`
(function, spec, `index.ts` each; a utility keeps its folder, decision
`shared-schema-file-per-resource`), the topic `index.ts`, exports added in their own lines of
`src/index.ts`. A zod `rankSchema` is not added: the issues that put a rank on an endpoint add it
with that endpoint.

## Database rule (for the issues that add a rank column)

`rank text NOT NULL COLLATE "C"`, an index on `(scope, rank)`, `ORDER BY rank`. The default
collation of a database is locale-aware (lower case before upper case, punctuation ignored) and
would disagree with the ASCII order of the alphabet. Prisma has no collation attribute for a column:
the migration SQL sets it.

## Tasks

Commits on `my-496-fractional-ranks`; every code commit comes with its tests, red first.

1. **Docs.** This plan (`docs:`).
2. **`rankBetween`.** Spec first: both neighbours, start, end, empty list, adjacent neighbours,
   invalid rank, wrong order, 1000 inserts at the start, at the end and between the same two
   neighbours (strictly ordered, length bounded). Then the constants and the function (`feat:`).
3. **`initialRanks`.** Spec first: lengths 0, 1, 61, 62, 1000; strictly increasing; valid ranks;
   inserts between neighbours stay one character longer at most; bad `n` throws. Then the function
   and the topic exports (`feat:`).
4. **Docs.** The decision record and its index line, `ai/map/packages.md` (`docs:`).

## Verification

`AGENTS.md` checks. The `COLLATE "C"` claim is checked once against a throwaway Postgres
(`atrium-pg-my-496`, port 55496): the ranks of a 1000-insert run sorted by
`ORDER BY rank COLLATE "C"` equal the JS order, and the default collation does not.
