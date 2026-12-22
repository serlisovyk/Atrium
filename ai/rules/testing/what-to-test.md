# Testing: what to test

## What to test

- **Shared schemas**: what a schema accepts and what it rejects.
- **Pure logic**: the scheduling algorithm, the link parser, fractional indexes, utilities, with the
  empty and the edge cases.
- **Invariants of pure functions**: a function whose result must satisfy a property for any input
  (ranks, the planner, parsers) also gets a property test with `fast-check`
  (`<file>.property.spec.ts`, `test.prop` of `@fast-check/vitest`, default run counts, no fixed
  seed: a failed run prints its seed). A counterexample becomes a plain example test first, then the
  fix. Examples stay for the named cases.
- **API services and endpoints**: status, body shape and every error case: a schema failure, a
  missing record, no or bad token, a conflict; the error envelope for an unknown route, a malformed
  body and an unexpected error.
- **Isolation**: every module with user or workspace data has a test where a second user gets `404`
  on the first user's records (`ai/rules/security/`).
- **Config**: a missing or malformed env variable stops the start and is named in the message.
- **Web services**: the request, a non-2xx answer, a payload that fails its schema.
- **Components**: every state that renders differently: pending, error, empty, filled, disabled.
- **Hooks**: the logic moved out of a component, through `renderHook` or the component that uses it.

## What not to test by default

- Plain constants and configuration without behavior.
- Styling classes, the browser's own behavior and a library's internals: test only how the project
  uses a library.
- Prisma itself or the generated migrations.
