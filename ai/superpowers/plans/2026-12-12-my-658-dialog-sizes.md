# Dialog sizes

**Goal:** MY-658. Behavior is in `../specs/2026-12-12-my-658-dialog-sizes.md`. No change to the API
or to `packages/shared`. Decisions: `own-components-and-css-modules`,
`ui-package-built-like-shared`.

## Author's answers (issue, 2026-12-12)

- Widths: narrow 28rem (the current `--dialog-width`), medium 36rem (the default), wide 60rem.
- Wide takes almost the whole window height: the body scrolls inside, the header with the title and
  the close button is pinned. Narrow and medium grow with the content, the body scrolls on overflow.
- Sizes: `ConfirmDialog` narrow; the task dialog and the create-task dialog wide; the rest medium.

## Choices made in this plan

- **Type and prop.** `DialogSize = 'narrow' | 'medium' | 'wide'` in `dialog.types.ts`, an optional
  `size` prop of `DialogProps`, default `'medium'`, written as `data-size` on the `<dialog>`.
  `ConfirmDialog` passes `narrow`.
- **Tokens.** `--dialog-width` is replaced by `--dialog-width-narrow`, `--dialog-width-medium` and
  `--dialog-width-wide` in the same group of `tokens.css` (nothing else reads the old one).
- **CSS.** `.dialog` keeps the medium width as its base; `&[data-size='narrow']` and
  `&[data-size='wide']` set the width; wide also sets `block-size: calc(100dvh - var(--space-8))`,
  the same margin the `max-height` already keeps. The grid (`auto` header row, `minmax(0, 1fr)` body
  row, body `overflow-y: auto`) already pins the header, so no markup change. The width stays
  `min(token, 100% - var(--space-8))`, which gives the phone layout.
- **Medium is the default,** so a dialog that needs medium is not edited; only `ConfirmDialog` and
  the two wide task dialogs get a change.

## Every dialog of the app

| Size   | Dialogs                                                                                                                                                                                                                                                                                       |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Narrow | every `ConfirmDialog`: user ban/unban in admin list, invite revoke, label delete, leave workspace, member removal, sprint delete, task template delete, task delete, comment delete, time entry delete                                                                                        |
| Wide   | `TaskDialog`, `CreateTaskDialog`                                                                                                                                                                                                                                                              |
| Medium | ban user, reset link, log out everywhere, invite, create and edit label, transfer workspace, create and delete project, shortcuts, create, edit, start and complete sprint, create, edit and delete status, create and edit task template, create and delete workspace (the default, no edit) |

## Tasks

1. `Dialog` and `ConfirmDialog`: type, prop, `data-size`, tokens, CSS. Tests first: a `Dialog` has
   `data-size="medium"` by default and the given size otherwise; `ConfirmDialog` is narrow; a CSS
   spec that the three width tokens exist with the author's values and that wide has a fixed block
   size.
2. `TaskDialog` and `CreateTaskDialog` pass `size="wide"`. Tests first: each renders a wide dialog.
3. Docs: the `dialog` line of `ai/map/packages.md`, the `css.md` token group note if it names the
   old token.

## Verification

The six commands of `AGENTS.md`; by hand in the browser (desktop and 390 px, keyboard and mouse,
both schemes): a narrow (delete a task), a medium (create a project) and a wide (the task dialog)
dialog; a long body scrolls with the header in place; `Escape`, the focus on opening and on closing.
