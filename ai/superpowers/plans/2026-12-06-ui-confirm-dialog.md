# UI ConfirmDialog Plan

**Goal:** one `ConfirmDialog` in `packages/ui` (on top of `Dialog` and `Button`) replaces
`MemberConfirmDialog`, so role change, member removal, leaving a workspace and revoking an invite
use the same dialog and `invites` stops importing `@features/members`.

**Spec:** none: the dialog looks and behaves as before, the existing specs of `member-actions`,
`leave-workspace-button` and `invite-item` pin it. Branch `my-453-ui-confirm-dialog`, issue MY-453.
`LogoutAllDialog` (auth) and `DeleteWorkspaceDialog` stay as they are; the initial focus of `Dialog`
is a separate issue.

## Component

`packages/ui/src/components/confirm-dialog/`: `confirm-dialog.tsx`, `index.tsx`,
`confirm-dialog.module.css` (the `.content` and `.buttons` rules of `MemberConfirmDialog`, moved as
they are), `confirm-dialog.spec.tsx`. Props in `types/confirm-dialog.types.ts`, exported from
`types/index.ts`, `components/index.tsx` and the package root.

`ConfirmDialogProps`: `title`, `description`, `confirmLabel`, `cancelLabel`, `closeLabel`, `isOpen`,
`onConfirm`, `onClose`. The package has no i18n, so every label is a prop. Confirm calls
`onConfirm`, then `onClose`; cancel only `onClose`. A closed dialog renders what `Dialog` renders
when closed (the body is empty, `isOpen && children`), so the spec matches `dialog.spec.tsx`.

Spec, written first and seen failing: title and description visible; confirm calls `onConfirm` and
`onClose`; cancel calls only `onClose`; Escape calls only `onClose`; closed, the description and the
buttons are absent.

## Switching the callers

- `member-actions`, `leave-workspace-button` (`members`) and `invite-item` (`invites`) import
  `ConfirmDialog` from `@atrium/ui` and pass `cancelLabel` and `closeLabel` from i18n.
- Deleted: `members/components/member-confirm-dialog/`, `types/member-confirm-dialog.types.ts` and
  their exports from `components/index.tsx`, `types/index.ts` and `features/members/index.ts`.
  `invites` no longer imports `@features/members`.

## Author decision: the "Cancel" label (2026-12-06, final)

Today the key is `members.cancel`, used by `MemberConfirmDialog` and `transfer-workspace-form`; a
third copy, `auth.sessions.cancel` (`LogoutAllDialog`), is out of scope. The locales had no shared
namespace.

- A new top-level `common` namespace with `common.cancel` (`uk` "Скасувати", `en` "Cancel"), in both
  locales (the shape of `uk` types `en`, so no separate type to change).
- `members.cancel` is deleted; the callers of `ConfirmDialog` and `transfer-workspace-form` use
  `common.cancel`. `shell.close` stays as the close label. `auth.sessions.cancel` stays: the auth
  feature belongs to a parallel branch.
- Rejected: moving `shell.close` to `common.close` (a rename across the app, outside this issue);
  `shell.cancel` ("shell" names the app frame); a per-feature `invites.cancel` (a duplicate per
  feature).

## Docs

- `ai/map.md`: the `packages/ui` row lists `ConfirmDialog`; the `members` row drops
  `MemberConfirmDialog`; kept within 12288 bytes (LF blob).
- `ai/rules/react.md`, `ai/rules/architecture.md`: no mention of `MemberConfirmDialog` today
  (checked with grep), nothing to change.

## Verification

Order: the component and its spec, `members` and `invites`, the i18n key, docs; after each step
`pnpm typecheck` and the package tests are green; at the end the `AGENTS.md` checks one by one. The
orchestrator checks the four dialogs in the browser (look, focus, Escape, keyboard).
