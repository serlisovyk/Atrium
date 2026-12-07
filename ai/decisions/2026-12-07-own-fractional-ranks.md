# Own fractional ranks, sorted with `COLLATE "C"`

Date: 2026-12-07 · Status: accepted

## Context

Statuses, board cards and tasks are reordered by drag-and-drop. A move must change one row, not
renumber the neighbours, and two people moving different cards must not overwrite each other's
positions.

## Decision

- A rank is a string of base-62 digits (`0-9A-Za-z`, in ASCII order), read as the fraction `0.d1d2...`;
  it never ends with `0`. `rankBetween(before, after)` (either side may be `null`) and
  `initialRanks(n)` live in `@atrium/shared`, as pure functions written test-first.
- Ranks compare as plain strings. A database column that holds one is `text COLLATE "C"` (byte order,
  the order of JS `<`) and is read with `ORDER BY rank`; the migration SQL sets the collation, Prisma has
  no attribute for it. The default locale-aware collation (`en_US.utf8`) sorts lower case before upper
  case and would disagree with the code.
- Appends and prepends step the first digit, so a run of them adds one character per ~30 inserts;
  repeated inserts between the same two neighbours add one per ~6, so a long rank means "rebalance with
  `initialRanks`", not a bug.

## Consequences

- One write per move; concurrent moves of different cards never touch each other's rows.
- Two clients inserting into the same gap can get the same rank: the order stays total only with a
  tie-break on the row id, which the tables that add a rank column must apply.
- The functions know nothing about tables; the rank column and its validation come with the issues
  that need them.

## Rejected

- A library (`fractional-indexing` and its relatives): about 100 lines of logic the project must
  understand, test and fit to its own alphabet and rebalancing anyway; the spec asks for own code.
- Integer positions (`position = 1, 2, 3`): an insert in the middle renumbers every row after it, which
  is many writes per drag and a conflict between two users moving at once.
- Float positions: precision runs out after about 50 halvings, and there is no signal to rebalance.
