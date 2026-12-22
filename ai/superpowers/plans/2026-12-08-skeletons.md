# Skeletons instead of spinners in lists

**Goal:** MY-485: `Skeleton` in `packages/ui` and placeholder rows in the lists of members, invites,
the two logs, the admin accounts and the overview blocks. Behavior: the spec of the same name.

## Author's decisions (2026-12-08, final)

- Placeholder rows: 5 in lists, 3 in overview blocks.

Nothing is left to decide in the plan; no stop for approval.

## Choices made in this plan

- **Two components in `ui`.** `Skeleton` (`shape`: `line` default, `circle`, `block`; `aria-hidden`)
  and `SkeletonList` (`label`, `count`, `children` repeated `count` times: a `status` with
  `aria-busy`, the gap of a list). The screen builds its row from `Skeleton` and `SkeletonList`
  repeats it. Rejected: a prop for the width and the font size (the row's own module sets them on a
  wrapper, so `Skeleton` stays one prop).
- **A line is `1lh` high** with the bar drawn on the content box (`background-clip`), so a
  placeholder line takes the height of the text line it stands for and the row does not jump; the
  wrapper in the row sets the font size.
- **Pulse** uses a new token `--duration-pulse` next to `--duration-spin`; reduced motion switches
  the animation off in the module, as the spinner does.
- **Row placeholders live in their feature**: `MemberItemSkeleton`, `InviteItemSkeleton`,
  `AuditItemSkeleton`, `AdminUserItemSkeleton`, each with its own module that mirrors the real
  item's layout. The audit one serves the log and the overview block; the overview block of invites
  is one `Skeleton` line.
- **Counts** are two constants in `shared/constants` (`SKELETON_LIST_ROWS = 5`,
  `SKELETON_OVERVIEW_ROWS = 3`). `MemberList` takes the overview count when it is given a `limit`,
  which is how the overview uses it.
- **Locale keys** are the existing `*.loading` ones: the label is unchanged.
- `ProjectsScreen`, `ProfileSection`, `InviteScreen`, `ResetPasswordScreen`, `TransferWorkspaceForm`
  keep their spinner (not in the issue's list, or no list shape). The pages `admin-users-page` and
  `admin-audit-page` are not touched: only the screens inside them.

## Shared files

The locale files are not touched. `ai/map/packages.md`, the plan and spec indexes: one line each.
`admin-users-screen` and `audit-log` change only their loading branch.

## Tasks

Commits on `my-485-skeletons`; each one with its tests (written first, seen red), the suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Skeleton.** Test first in `ui`: the line, circle and block shapes, hidden from assistive
   technology; the list is a `status` named by the label, `aria-busy`, with `count` rows; the token.
   Then the components, the token, the exports (`feat:`).
3. **Lists.** Test first, with a held request: members page (5), invites (5), workspace log (5),
   admin accounts (5) and admin log (5) show the labelled status with that many rows and no list
   items; the overview shows 3 member rows, 3 event rows and one line for invites. Then the row
   placeholders, the screens and the counts (`feat:`).
4. **Docs.** `ai/map/packages.md`, the loading-state rule in `ai/rules/react.md` (`docs:`); the two
   indexes went in with the plan.

## Verification

The checks of `AGENTS.md`, and the browser on a throwaway API with the network slowed: each screen
above loading, desktop and 390 px, both themes, reduced motion; the row height before and after the
load.
