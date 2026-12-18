# Markdown field returns to edit mode after the form is sent

**Goal:** MY-783. Web only. The author's answer (2026-12-18) is final, no open questions.

## Decision

On a successful reset `Form` gives its fields a new `key`, so every field remounts and returns to
its initial state, the «Редагувати» mode included: one solution for every form, no reset logic in
`MarkdownField`.

- `useFormController` keeps a `resetCount` state, adds one after `reset(defaultValues)`, and returns
  it as `resetKey`. `Form` wraps the rendered fields (plain and chip) in a `Fragment` with
  `key={resetKey}`.
- `useRestoreFocus` remembers the element that had the focus; a remounted field is a new element,
  so it also remembers its `name` and, when the old element is gone, focuses the field of the form
  with that name. Without it the focus would be lost after sending a comment.
- Forms with `MarkdownField`: the comment form is the only one with `isResetOnSuccess`; the task
  creation and the template forms live in dialogs that close on success; the task description does
  not use `MarkdownField`; comment edit is not a markdown form with a reset. So the fix in `Form`
  covers them all and nothing else changes.

## Tests (first, seen red)

- `markdown-field.spec.tsx`: a form with `isResetOnSuccess`, switch to «Перегляд», submit: the text
  area is visible and empty, the preview is gone, the mode is «Редагувати». A failed submit keeps
  «Перегляд».
- `form.spec.tsx`: the focus stays in the field after the reset.

## Check

The checks of `AGENTS.md`; the comment form in the browser at desktop width and 390 px, keyboard
and mouse, both schemes.
