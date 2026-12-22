# Testing Rules

The project keeps an automated suite on Vitest. `pnpm test` runs it once in every package that has
tests; a package's own `test:watch` script watches. Work is test-driven. Why: decision
`tests-commit-with-code`.

## Files

- [Testing: TDD and kinds of tests](tdd-and-kinds.md): the test-first way of working, the kinds of
  tests and where each runs.
- [Testing: what to test](what-to-test.md): what a change must cover and what is not tested by
  default.
- [Testing: structure, coverage and mocking](structure-and-mocking.md): how a test is built,
  coverage, what may be mocked.
- [Testing: manual API check](manual-api-check.md): calling an endpoint by hand on a throwaway
  server, database, Redis and storage.
