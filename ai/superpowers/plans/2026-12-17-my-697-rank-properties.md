# Property-based tests of the fractional ranks

**Goal:** MY-697. The first property-based tests of the project, on `rankBetween` and `initialRanks`
in `packages/shared`, with `fast-check`. No behavior changes, so there is no spec.

**Decisions:** none new. `fast-check` is already an author choice in the design spec (the stack
table, the testing section), and no rule asks a record for a dev dependency. It follows
`tests-commit-with-code` as far as the rule allows: the code under test exists, so the properties
cannot fail first (`ai/rules/testing/tdd-and-kinds.md`) and are a `test:` commit proven by breaking
the code.

## Author's answers (issue, 2026-12-17)

1. The rank-length limit after 1000 random inserts is the measured worst case on the current
   algorithm times 2; the measurement and the number are below.
2. Default run counts (100); the insert series runs fewer times. No fixed seed: fast-check prints
   the seed of a failed run.
3. A property that finds a bug gets a minimal plain example test first, then the fix, in one commit,
   and is reported.

## Versions (checked with Context7 and npm)

`fast-check` 4.11.0, not the 5.x line: 5.0.x is a day old and pnpm's minimum release age stays on;
`@fast-check/vitest` 0.6.2 accepts `fast-check ^4.10.3` and has peer `vitest ^4.1.0 || ^5.0.0` (the
repo has 5.1.2). The API is `import { fc, test } from '@fast-check/vitest'`;
`test.prop([arbitraries], parameters?)(name, predicate)`, with `fc.Parameters` (`numRuns`) as the
optional second argument. Both go into the pnpm `catalog:` and into `devDependencies` of
`packages/shared`.

## Measurement of the limit

A series of 1000 inserts into a list that starts empty; each insert picks a slot: the start, the end
or a random one (one third each), and calls `rankBetween` between the neighbours. 500 series, three
runs of the script:

- the longest rank of a series: median 11, worst 13 every time;
- with uniformly random slots only (no start or end bias): worst 6.

The generator of the property is the stricter one (start, end, random), so the limit is **2 x 13 =
26** characters. For scale, 1000 inserts at the start only give 33 and 1000 inserts at one middle
slot give 168: those adversarial shapes are not what the property claims, and they are not a bound
of the algorithm.

## Design

- **Test helper** `ranks/testing/` (next to `constants` and `utils`, not exported from
  `ranks/index`): `rank.arbitraries.ts` (`rankArbitrary`: 1 to 10 characters of `RANK_ALPHABET` that
  match `RANK_PATTERN`; `rankPairArbitrary`: two different ranks in ascending order, type
  `RankPair`; `slotArbitrary`: a fraction in `[0, 1)` that is often exactly the start or the end)
  and `rank-testing.constants.ts` (`SERIES_LENGTH` 1000, `SERIES_RUNS` 10, `MAX_SERIES_RANK_LENGTH`
  26, `MAX_INITIAL_RANKS` 5000). Each arbitrary is written once and used by the specs of both
  functions; the coverage config skips the folder.
- **`rank-between.property.spec.ts`** next to `rank-between.spec.ts`: for any `a < b` the result is
  strictly between and valid; with only a lower or only an upper bound it is strictly above or below
  and valid; the series: after 1000 inserts the list is strictly ascending (the order of insertion,
  every rank unique), every rank is valid and none is longer than `MAX_SERIES_RANK_LENGTH`.
- **`initial-ranks.property.spec.ts`**: for any `n` in `0..MAX_INITIAL_RANKS` there are `n` valid,
  strictly ascending ranks.
- **Rule:** one bullet in `ai/rules/testing/what-to-test.md` (pure logic): a property test fits a
  pure function with an invariant (ranks, the planner, parsers), in `<file>.property.spec.ts`. Map:
  `packages.md` names the helper folder on the `ranks` line.

## Steps (each is a commit)

1. `docs:` this plan.
2. `build:` `fast-check` and `@fast-check/vitest` in the catalog and in `packages/shared`.
3. `test:` the helper and the two property specs, proven red by returning `before` from
   `rankBetween` (not committed).
4. `docs:` the rule, the map line, the index line.

## Verification

- The checks of `AGENTS.md`; the time of `pnpm --filter @atrium/shared test` before (6.1 s in
  Vitest, 28.7 s wall with pnpm) and after.
- Break `rankBetween` (return `a`) locally: the property fails with a minimal counterexample and a
  seed; restore it.
