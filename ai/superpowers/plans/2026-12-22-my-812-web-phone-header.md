# Web: the header on a phone

MY-812. At 390 px the workspace switcher lies on top of the logo, and with a running timer or a lost
connection the account link leaves the screen. Spec:
`../specs/2026-12-22-my-812-web-phone-header.md`.

## Decisions

- "Narrow" is below 48 rem, the breakpoint of `useIsDesktop` and of the drawer sidebar. No rule
  changes at 48 rem and above.
- The language, the theme and the accessibility settings are one flat menu with two groups, not
  menus in a menu: `MenuGroup` is added to `packages/ui` next to `MenuItemRadio`.
- The header renders one variant, chosen by `useIsDesktop`, so the other one is in no tree: not
  reachable, no second dialog.
- The logo steps back by CSS alone: the word, then the mark, wraps into a clipped line. No width of
  a particular set of buttons is written anywhere, so it holds for the timer, the connection sign
  and a larger text size.
- What still does not fit (the timer at 320 px, the timer with the connection sign, a larger text
  size) wraps the buttons to a second row. Nothing is moved out of the header.
- The sign-in pages keep their three buttons: they fit at 320 px. The help and privacy header has
  the same overlap as the main one and takes the same menu.

## Steps

1. `ui`: `MenuGroup` with its spec and a showcase example.
2. `features/preferences`: the radio items of the language and of the theme in components of their
   own, `PreferencesMenu` with the accessibility dialog, texts `preferences.menu.label`.
3. `app/layout`: `HeaderPreferences` chooses the variant; `Header` and `HelpHeader` use it.
4. The narrow layout of the header: logo, gaps, the account link, the compact size below 21 rem, the
   second row. A menu returns the focus to its button and scrolls when it is taller than the screen.
5. Help (`accessibility`, `uk` and `en`) and the map.

## Verification

- Specs first for each step; `pnpm verify`; the three Playwright scenarios.
- In a browser at 320, 360, 390, 430, 768 and 1280 px, both schemes and languages, with and without
  a timer and a lost connection: the boxes of the header elements are measured by script, axe runs
  on the open menu.
