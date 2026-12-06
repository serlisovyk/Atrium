# Audit events carry a details object and may have no target

Date: 2026-12-06 · Status: accepted

## Context

The account events of `audit-events-without-foreign-keys` needed ids, a type and a ban reason. The
workspace events say more (the old and the new name of a rename, the role of an invite) and some have no
account as their target (a workspace created, an invite revoked).

## Decision

- `AuditEvent` has a nullable `details` column (`jsonb`), an object of strings; `reason` stays the ban
  reason. The shared schema is `z.record(z.string(), z.string())`, and the API parses what it reads, so
  a malformed row fails loudly instead of being cast.
- `targetId` is nullable: it is set only when an event is about an account (a role changed, a member
  removed or left, ownership transferred). A target of none is answered as `null`, like a gone account.
- `details` holds names, slugs, roles and ids, never a password, a hash, a token or a link. The keys of
  each type are in the spec of the workspace audit log.
- The log of a workspace is read by owner and admin only; a member, a guest and a stranger get the same
  `404`, so the log is not announced (the guard's `403` for a role that is not allowed does not apply to
  it).

## Consequences

- A new event type needs a spec row of its keys, not a migration for a column.
- A reader cannot filter or index by a key of `details`; none is needed yet.
- Rejected: a column per fact (mostly empty), a zod union per type (the log is read, never branched on),
  the workspace id as the target (it never names an account), a second mode of `@WorkspaceMember` for one
  route, and `403` for a member of the workspace (it would tell them a log exists).
