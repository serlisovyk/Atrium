# React Hook Form and i18next

Date: 2026-12-04 · Status: accepted (not implemented)

## Context

The web app has forms (register, login, workspaces, invites, the account) and must speak Ukrainian
first and English second. The zod schemas in `@atrium/shared` already describe every input
(`2026-12-04-zod-schemas-in-shared-package.md`), so a form library should reuse them rather than
repeat the rules.

## Decision

- Forms use React Hook Form with the zod resolver, validating with the same schemas as the API; a
  server error of a field is shown at that field.
- Text uses i18next with react-i18next and typed keys, so a missing key fails the typecheck.
  Ukrainian is the fallback language; every visible string goes through it.
- The language stays i18next's own state, not copied into another store.
- The author chose both on 2026-12-04.

## Consequences

- One source of truth for validation, on both sides of the wire.
- Every string is a key from the first screen; components of `packages/ui` take strings as props
  and know nothing of i18n.
- Rejected: TanStack Form (younger and less common, with no gain over the resolver we need);
  Lingui (a compile step with macros, for little benefit here); Paraglide (a smaller ecosystem and
  a build tool of its own).
