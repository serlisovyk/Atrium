# Dialog, avatar and toast

**Goal:** MY-418: `Dialog`, `Avatar` and `Toast` in `packages/ui`, exported from `@atrium/ui`.
Behavior is in the spec `2026-12-05-dialog-avatar-toast.md`. The choices below follow
`own-components-and-css-modules` and `ui-package-built-like-shared`; icons follow the new record
`visual-style-clarity-lucide-in-ui`.

## Author's decisions (final, 2026-12-05)

- `Toast` is only a component: `onClose` and a duration prop, 5 s by default. The queue, a provider
  and `useToast` come with the first screen that needs them.
- The avatar colour: a palette of 6 to 8 colours from the tokens, chosen by a hash of the id. A pair
  that needs a new token is added to `tokens.css` for both themes.

## Findings

- The existing tokens hold one tint pair (`--color-accent-soft` and `--color-accent-text`), so the
  palette needs new ones: six pairs, the first reusing the accent pair, the others new. Contrast of
  every pair (WCAG): light 5.6 to 7.8, dark 7.8 to 8.8, all above 4.5.
- `installBrowserStubs` already stubs `showModal` and `close`, but `close` fires no `close` event,
  the focus does not return and Escape does nothing. The stub is extended to behave like the browser
  in those three points, so the component tests can state them.
- The author chose `lucide-react` in `packages/ui` too: the close buttons use its `X`, the menu
  check its `Check` instead of the hand-drawn SVG, and `ICON_STROKE_WIDTH` moves from `apps/web` to
  `@atrium/ui`.

## Layout

`src/components/<dialog|avatar|toast>/`, each with `index.tsx`, the component, `*.module.css`, a
spec; `dialog/hooks/use-dialog/`, `avatar/utils/{get-initials,get-avatar-tone}/` with their specs,
`avatar/constants/`, `toast/hooks/use-auto-close/` and `toast/constants/`.
`src/constants/icon.constants.ts` holds `ICON_STROKE_WIDTH`. Props in `src/types/`.

## Tasks

Commits on `my-418-dialog-avatar-toast`; each with its tests, the suite green.

1. **Docs.** This plan, the spec and the decision record (`docs:`).
2. **Lucide.** `lucide-react` into the catalog and `@atrium/ui`, `ICON_STROKE_WIDTH` exported from
   it and imported by `apps/web`, the menu check drawn with `Check`; the existing tests stay green
   (`refactor:`).
3. **Dialog.** Test first: opens and closes with `isOpen`, Escape, the close button, `onClose` once,
   focus back on the opener, the title as the accessible name, no body while closed. Includes the
   extended browser stub and its test (`feat:`).
4. **Avatar.** Test first: initials (one word, two words, Cyrillic, extra spaces, empty), one id one
   tone, the accessible name. Includes the tokens in both themes (`feat:`).
5. **Toast.** Test first: `role="status"`, closes after the duration (fake timers) and by the
   button, `onClose` once (`feat:`).
6. **Docs.** `ai/map.md` and the index lines of plans and specs (`docs:`).

## Verification

The checks of `AGENTS.md`. In the browser, on a throwaway page that is not committed, port 5418: the
dialog by keyboard (Tab, Escape, focus back) and mouse, the avatar contrast, the toast closing by
itself and by the button; desktop and 390 px, light and dark.
