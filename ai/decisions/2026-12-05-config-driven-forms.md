# A form is a schema and a field array

Date: 2026-12-05 · Status: accepted

## Context

Login and register each had a hook (`useLoginForm`, `useRegisterForm`) with the same body: the form
state, the resolver, the server errors, the pending state and the double-submit guard, plus a
component that spelled out every input. Workspaces, invites and the account would add more copies.

## Decision

- A form is described by data: a zod schema of `@atrium/shared` and an array of field configs. One
  `Form` component of `shared/forms` renders it and owns the submit flow. No hook is exported to
  consumers.
- The hook inside `shared/forms` imports no DOM API, axios or `@atrium/ui`, so the folder could move
  into a package later by moving it.
- The texts of a form-level error are keyed by the API error code (`errors.form.*`), also
  `INVALID_CREDENTIALS`: it is a code of the contract, not auth markup.

## Consequences

- A new form is a constant and a `<Form>`; a new field type is one `case` in `FormField`.
- Field and submit texts are typed keys by convention (`<feature>.fields.*`,
  `<feature>.<form>.submit`).
- Rejected: a hook per form (the copies above, and every fix lands in each).
- Rejected for now: a separate `packages/forms`. There is one client and a mobile app is a non-goal,
  so a package would add a build for nobody.
