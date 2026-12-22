# UI: a closed combobox list takes no clicks

**Goal:** MY-792. In the task link form, a click on «Додати зв’язок» right after picking a task
chose the first option of the closed task list instead of submitting the form.

## Cause

`.list` of `combobox-field.module.css` sets `display: grid` on its base rule. That overrides the
browser rule `[popover]:not(:popover-open) { display: none }`, so the closed list (`opacity: 0`)
stays in the layout over the controls beneath it and `elementFromPoint` returns its `li`.
`multi-select-field.module.css`, `menu`, `date-field`, `tooltip`, `popover-chip` and the filters
panel keep `display` off the base rule and are not affected. `mention-suggestions`
(`popover="manual"`, no animation) has a base `display: grid` too: mounted only while open, but it
breaks the rule below, so it is fixed the same way (orchestrator review).

## Decision (the author, 2026-12-19)

`display: grid` moves to `&:popover-open` of the combobox list; the base rule keeps the closed look
(`opacity: 0`, `scale`) and `display … allow-discrete` in the `transition`, so the browser rule
hides the list once the exit ends and the animation (`@starting-style`) is the same. Not
`pointer-events: none`: it hides the symptom while the closed list stays in the layout.

## Test

jsdom does not apply the CSS of a module, so a spec cannot click through a real closed list. The
closest honest test reads `combobox-field.module.css` as text, as `tokens.spec.ts` does with its
CSS: the base `.list` rule declares no `display` and the `:popover-open` block declares
`display: grid`. The same spec asserts that the base `.list` of `multi-select-field.module.css`
declares no `display` (it is correct today; the spec keeps it so). Red first against the current
combobox CSS. The real behavior is checked in the browser (the task link form, a click right after a
pick) and `elementFromPoint` at the button.

## Changes

1. `combobox-field.module.css` and `mention-suggestions.module.css`: `display: grid` from the base
   `.list` to `&:popover-open`.
2. `popover-display.spec.ts` in `packages/ui/src/styles`, next to `tokens.spec.ts`: the check above.
3. `ai/rules/css.md`: one line, a popover's `display` only in its open state.

## Verification

Red then green of the new spec; `pnpm --filter @atrium/ui typecheck test`; the browser check at
desktop width and 390 px, keyboard and mouse, both schemes, with the open and close animation
unchanged; `pnpm verify` once, last.
