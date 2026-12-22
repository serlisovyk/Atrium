# Component showcase of packages/ui

Spec for MY-644: one dev-only page that shows every component of `@atrium/ui` in its states, in both
themes and both languages. Web only: no API, `packages/shared` or `packages/ui` change.

## The route

- `/dev/ui` shows the showcase when the app runs from the dev server (`import.meta.env.DEV`). It
  needs no session and has no shell: its own page with its own toolbar.
- In a production build the path is a not-found page like any unknown path, and the production
  bundle holds no code of the showcase (the page, its sections, its sample data).

## The page

- A toolbar that stays at the top: the theme (light, dark), the language (`uk`, `en`) and the
  container width (390 px, full). The theme and the language apply to the whole page; the width
  limits the area the sections render in, so a narrow screen can be checked on a wide monitor.
  Leaving the page puts the theme and the language back; nothing is saved to the account or to the
  storage.
- A list of links to the sections, then one section per component of `@atrium/ui` (a family such as
  `Menu`, `MenuItem` and `MenuItemRadio` shares one), each with an `h2` named after its components
  and its own examples: variants and sizes, `disabled`, loading, error and empty states, a long
  text, and sample text in the active language.
- Every example works: a field takes input, a dialog opens and closes with Escape, a menu opens from
  the keyboard, a toast can be shown again.
- The sections are plain React examples next to the page; the page's own labels are English, a dev
  tool is not product copy.

## Kept in step

A test fails when a component exported by `@atrium/ui` has no section, so a new component cannot
skip the showcase.

## Not in this change

Storybook, visual snapshot tests, a prod build with the page, a link to the page from the app.
