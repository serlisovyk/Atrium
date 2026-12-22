# Avatar image and file drop zone

**Goal:** MY-553, spec `ai/superpowers/specs/2026-12-15-my-553-avatar-image-drop-zone.md`.
`packages/ui` only, plus the showcase sections the rule asks for (`ai/rules/react/components.md`).
No author decision is open: the issue's answers (2026-12-15) fix `shape="square"` on `Avatar`, the
name `FileDropZone` and a native `<progress>`.

**Decisions:** `own-components-and-css-modules`. Texts as props: `DateField` takes `labels`,
`LoadError` takes strings; no i18n in `packages/ui`.

## Choices made in this plan

- **Avatar image state without an effect.** A `useAvatarImage(src)` hook keeps `{ src, status }` of
  the last event and derives `loading` when the stored `src` is not the current one, so a new `src`
  resets without an effect. The initials stay in the DOM under the image; `data-image="loaded"`
  hides them, `failed` removes the `<img>`.
- **No flash.** The `<img>` is `opacity: 0` until `load`, so a broken-image glyph or a half-painted
  frame never shows over the initials.
- **`shape` is a `data-shape` attribute** next to `data-tone`; the square takes `--radius-sm`.
- **One zone button, description outside its name.** The button has `aria-labelledby` on the label
  span and `aria-describedby` on the description span (and the message), so the name stays short.
  Its children take no pointer events, so `dragenter` and `dragleave` fire only on the button.
- **Check in a pure function.** `isFileAccepted(file, accept)` (extension, exact type, `type/*`) in
  the component's `utils/`, with its own spec; the size is one comparison in the hook.
- **Busy is not disabled.** While `progress` is set the button stays focusable (`aria-busy`) and
  ignores input; only `disabled` is the native attribute and the dimmed look.
- **Keyboard test.** The repo has no `user-event`; Enter and Space on a native `button` are the
  browser's own behavior, so the spec proves the button is real and focusable and that its click
  opens the input, and the keys are walked by hand in the browser. No new dependency.
- **Icon** `Upload` of `lucide-react` with `ICON_STROKE_WIDTH`.

## Tasks (commits)

1. `docs:` this plan and the spec.
2. `feat:` `Avatar` with `src` and `shape` (test first in `avatar.spec.tsx`), its showcase examples.
3. `feat:` `isFileAccepted` and `FileDropZone` (tests first), its showcase section.
4. `docs:` `ai/map/packages.md`, the two indexes.

## Manual check (Chrome, `/dev/ui` on the dev server)

Desktop and 390 px; light and dark; avatar with a working, a slow and a broken `src`, circle and
square; the zone by mouse, by Tab then Enter and Space, a real drag of an image, a PDF and a too big
file onto it, the progress, the error from outside, disabled; forced colors emulated.
