# API tests live outside src, by kind

Date: 2026-12-05 · Status: accepted

## Context

The API tests were split: a unit test next to a service, a guard or the filter, e2e and integration
tests in `tests/`. A unit test of a service or a guard mocks the world around it and repeats what
the HTTP test already proves.

## Decision

- Every API test lives in `apps/api/tests/`, grouped by kind: `e2e/` (the app built from
  `AppModule` in-process, Prisma mocked), `integration/` (a real PostgreSQL), `unit/`.
- A service, a guard, a filter or a controller is tested through HTTP in e2e. A unit test is for a
  pure function with many cases (`validateEnv`, `toErrorCode`).
- `apps/web`, `packages/shared` and `packages/ui` keep their tests next to the code: their units
  are components and functions that a test drives directly.

## Consequences

- `src` of the API holds only code that ships; Vitest `unit` runs `tests/unit` and `tests/e2e`,
  `integration` runs `tests/integration`.
- A behavior of a non-pure unit is proven by an HTTP test or moves into a pure function first.
- Rejected: tests next to the files in `src` (the layout the other packages use): in the API the
  meaningful boundary is the endpoint, not the class.
