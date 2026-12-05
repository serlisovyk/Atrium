# Text Field, Password Field and Spinner Plan

**Goal:** `packages/ui` gets the pieces the login and register forms need: a labelled text field, a
password field with a show/hide button and a loading indicator.

**Spec:** `2026-12-04-account-and-workspaces-design.md`, "UI base". No new screen behaviour, so no
spec of its own. Branch `my-409-text-fields-spinner`, issue MY-409.

## Design

- `TextField`: a `<label>`, the `<input>`, an optional hint and an optional error. The input takes
  every native input prop and `ref` (React 19, a plain prop), so React Hook Form's `register` works.
  An id comes from `useId` unless the caller passes one. `aria-describedby` lists the hint id and the
  error id (and the caller's own value); an error sets `aria-invalid` and renders as `role="alert"`.
  An optional `action` node sits inside the field box, after the input: that is how `PasswordField`
  reuses it.
- `PasswordField`: `TextField` with `type` switched between `password` and `text` and a ghost `Button`
  as the action. Its text is the prop `showLabel` or `hideLabel` (visible text, no icons); the button
  has `aria-controls` of the input. All strings are props.
- `Spinner`: a CSS ring with `role="status"` and `aria-label` from the required `label` prop; under
  `prefers-reduced-motion` the ring stops turning and stays as a static arc.
- Tokens: `--spinner-size`, `--spinner-thickness`, `--duration-spin`. Colours reuse existing roles:
  `--color-border` for the field boundary (3:1), `--color-danger` for the error.
- Out of scope: select, checkbox, a form wrapper, icons.

## Tests first

- `TextField`: found by `getByLabelText`; hint and error are in `aria-describedby`; an error sets
  `aria-invalid` and is announced; no error means no `aria-invalid`; `ref` reaches the input; a given
  `id` is kept.
- `PasswordField`: hidden by default; the button toggles the type and its name; `aria-controls`
  points at the input; label, hint and error work as in `TextField`.
- `Spinner`: `getByRole('status', { name })`.

## Verification

The `AGENTS.md` checks, then the three components in the browser (desktop and 390 px, keyboard and
mouse, both themes) on a temporary page in `apps/web` that is removed before the commit.
