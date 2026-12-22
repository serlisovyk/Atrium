# Audit event icons

**Goal:** MY-476: every row of the workspace log and the accounts audit log shows a lucide icon in a
coloured circle that tells the kind of event at a glance. The text stays the main content.

**Decisions:** `queries-layer-and-api-query-keys` and `session-area-and-components-folder` (layout
only).

## Choices made in this plan

- **One map in `features/audit`.** `constants/audit.constants.ts` holds `AUDIT_EVENT_ICONS`, a
  `Record<AuditEventType, { icon: LucideIcon; category: AuditEventCategory }>`, and the default
  entry (`Circle`, `people`). `utils/get-audit-event-icon/` returns the entry of a type and the
  default for a type that is not in the map. `Record<AuditEventType, ...>` makes a missing type a
  typecheck error; the spec iterates `Object.values(AUDIT_EVENT_TYPE)` so it fails too.
- **The icon lives inside `AuditItem`.** Its props (`event`) do not change, so the overview of
  MY-473 reuses the row and gets the icons.
- **Three categories, three colour roles, one new token.** `danger` uses `--color-danger` on the new
  `--color-danger-soft` (`#fde1de` light, `#3a100d` dark, 5.02:1 and 7.56:1), `people` uses
  `--color-text-muted` on `--color-surface-sunken`, `settings` uses `--color-accent-text` on
  `--color-accent-soft`. The author chose a tinted red circle over a neutral one; the token joins
  the colour group after `--color-danger`, and `tokens.spec.ts` checks its pair (4.5:1) in both
  schemes.
- **Decorative.** The icon has `aria-hidden`; the circle has no text.

## Map: type to icon to category

| Event type               | Icon             | Category   |
| ------------------------ | ---------------- | ---------- |
| `account_banned`         | `Ban`            | `danger`   |
| `workspace_deleted`      | `Trash2`         | `danger`   |
| `member_removed`         | `UserRoundMinus` | `danger`   |
| `account_unbanned`       | `ShieldCheck`    | `people`   |
| `ownership_transferred`  | `Crown`          | `people`   |
| `invite_created`         | `MailPlus`       | `people`   |
| `invite_revoked`         | `MailX`          | `people`   |
| `invite_used`            | `MailCheck`      | `people`   |
| `member_role_changed`    | `UserRoundCog`   | `people`   |
| `member_left`            | `DoorOpen`       | `people`   |
| `workspace_created`      | `Building2`      | `settings` |
| `workspace_renamed`      | `Pencil`         | `settings` |
| `workspace_slug_changed` | `Link2`          | `settings` |
| `password_changed`       | `KeyRound`       | `settings` |
| `password_reset`         | `LockKeyhole`    | `settings` |
| `reset_link_created`     | `Link`           | `settings` |
| `logged_out_everywhere`  | `LogOut`         | `settings` |
| unknown type (default)   | `Circle`         | `people`   |

**Decided by the author:** `invite_revoked` and `account_unbanned` stay neutral (access, not
damage), `workspace_created` and `logged_out_everywhere` are `settings`, and the danger circle gets
a soft red background.

## Layout

- `features/audit/constants/audit.constants.ts` (map), `utils/get-audit-event-icon/` (lookup, spec),
  `types/audit-event-icon.types.ts`, `components/audit-event-icon/` (the circle, spec).
- `components/audit-item/` renders the circle; its props do not change.
- `ai/map/web.md`.

## Tasks

1. **Docs.** This plan (`docs:`).
2. **Map.** The map and the fallback (`feat:`). Test first: every type of `AUDIT_EVENT_TYPE` has an
   icon and a category; an unknown type gets the default icon.
3. **Rows.** The circle in `AuditItem` (`feat:`). Test first: a row renders an `aria-hidden` icon
   for a ban and for a role change, and for an unknown type does not throw.
4. **Docs.** The map of the web area (`docs:`).

## Verification

The checks of `AGENTS.md`; no browser check here, the controller opens both logs.
