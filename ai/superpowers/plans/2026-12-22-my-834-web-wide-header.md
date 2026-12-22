# Web: the header from 48 rem

MY-834. From 768 px the header does not fit with a running timer or a lost connection: the workspace
switcher lies on the logo and the buttons leave the screen. Spec:
`../specs/2026-12-22-my-834-web-wide-header.md`.

## Ways compared

- CSS wrap-and-clip, as the logo does below 48 rem: it works inside one box, but what gives way is
  spread over several buttons in an order, and flex cannot say "these labels before that word".
- Container queries: they see the width of the header, not what is in it, so each state would need
  widths of its own.
- Measuring (chosen): the header adds one step at a time until its content fits. The steps are a
  list in one attribute, the rules of each step are custom properties the parts already read.

## Decisions

- The hook removes the steps and adds them again, all in one task, so nothing is painted between.
- It runs when the box of the header changes (window, text size), when its content changes (children
  and text) and when fonts arrive. It only writes an attribute, which it does not watch, and the
  result depends on the content alone, so it cannot loop.
- Steps, in order: `labels` (help, language, theme, accessibility), `brand` (the word), `names`
  (workspace and account, ellipsis), then for what is left `compact` (paddings, gaps, the text of
  the connection sign) and `wrap` (a second row of buttons). No button leaves the header.
- The steps only take away: labels still need 75 rem of header, as before.
- The rules live inside `@media (width >= 48rem)`, so nothing changes below it.
- A button whose label can give way gets the app's `Tooltip`, shown only while the label is hidden.
  The sign-in pages ask for none.

## Steps

1. `app/layout`: `fitHeader` and `observeHeaderFit` with specs, `useHeaderFit` in `HeaderFrame`, the
   rules of the steps; the parts read the custom properties.
2. `ui`: `Tooltip` reads its visibility, `Menu` takes a `tooltip`; `features/preferences` and
   `HelpLink` ask for it from the header.
3. Help (`accessibility`, `uk` and `en`) and the map.

## Verification

- Specs first; `pnpm verify`, `pnpm size`, the three Playwright scenarios.
- In a browser, a script measures the boxes of the header before and after at 320 to 1920 px, both
  languages, every state, text 100 % and 125 %; below 768 px and the plain header at 1280 px must be
  identical. Live resize, timer and connection, keyboard, axe.
