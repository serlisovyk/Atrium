# UI Dialog Initial Focus Plan

**Goal:** `Dialog` opens with the focus on the first control of its body, not on the "×" of the
header; `ConfirmDialog` opens on "Cancel"; a dialog with nothing focusable in its body focuses
itself. The "×" stays in the Tab order, only not the first stop.

**Spec:** none: no new screen, the behavior is pinned by the specs of `Dialog` and `ConfirmDialog`.
Branch `my-455-ui-dialog-focus`, issue MY-455. Feature components in `apps/web` are out of scope.

## Why it happens

`showModal()` focuses the first focusable element of the dialog, and the header comes first.
Children mount in the same commit that sets `isOpen` (`{isOpen && children}`), so inside the effect
of `useDialog`, after `showModal()`, the body is already in the DOM and can be queried.

## Recommendation: a body ref and a query in `useDialog`

- `useDialog(isOpen)` also returns `bodyRef`; `Dialog` puts it on the body `<div>`.
- After `showModal()` the effect focuses, in this order: the first element of the body with
  `data-autofocus`; else the first focusable element of the body (a selector list in `constants/`:
  `a[href]`, `button`, `input`, `select`, `textarea`, `[tabindex]`, all without `:disabled`,
  `[hidden]` and `tabindex="-1"`); else the dialog itself (`tabIndex={-1}` on `<dialog>`).
- `ConfirmDialog` marks its "Cancel" button with `data-autofocus`; any feature dialog may do the
  same when a control other than the first is the right start.
- Focus return to the opener stays native: `close()` restores it; the existing spec keeps pinning
  it.
- The rule goes to `ai/rules/react.md` (overlays): a dialog starts on the first control of its body,
  `data-autofocus` overrides it.

Specs, written first and seen failing: focus on the first field of the body (the "×" is not
focused); `data-autofocus` wins over an earlier control; a body without focusable elements focuses
the dialog; disabled controls are skipped; "Cancel" is focused in `ConfirmDialog`; the opener focus
return and Escape specs stay green.

## Author decision (2026-12-06, final)

The recommendation stands: `data-autofocus`, then the first focusable element of the body, then the
dialog. No `initialFocusRef` prop. `tabIndex={-1}` on the `<dialog>` for the fallback is accepted.

## Alternatives

1. **`autoFocus` on the field (React).** React calls `focus()` at mount, when the `<dialog>` is
   still closed and not rendered, so it does nothing; the native `autofocus` attribute works with
   `showModal()` but needs a change in every feature dialog (out of scope) and gives no fallback to
   the dialog. Rejected.
2. **A prop `initialFocusRef` on `Dialog`.** Explicit, but every caller passes a ref and `Dialog`
   still needs the fallback search for the common case. Possible later on top of the recommendation.
3. **Focus the title/dialog always, no search.** Safe, but the keyboard user presses Tab to reach
   the field, which is the complaint. Rejected.
4. **Reorder the DOM (the "×" after the body, positioned by CSS).** Visual and DOM order diverge,
   which breaks reading order. Rejected.

## Docs

- `ai/rules/react.md`: one line in the overlay bullet as above.
- `ai/map.md`: no change (the `dialog` entry stays), size stays within 12288 bytes.

## Verification

Order: the hook specs, the hook, `ConfirmDialog`, the rule; `pnpm typecheck` and the `@atrium/ui`
tests after each step; at the end the `AGENTS.md` checks one by one. The orchestrator checks in the
browser: the create-workspace dialog puts the cursor in the name field, the remove-member dialog
starts on "Скасувати", Escape and the focus return work.
