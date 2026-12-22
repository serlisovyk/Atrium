# Project settings: a menu of sections and a card for each

Spec for MY-668: the settings page of a project (`2026-12-04-atrium-design.md` has the scope). Web
only, no API, `packages/shared` or `packages/ui` change.

## Behavior

- The page keeps its header (back link, «Налаштування проєкту») and shows a section menu on the left
  and the card of the chosen section on the right. Only the chosen section is rendered.
- Sections and addresses (`/workspaces/<slug>/projects/<KEY>/settings/<section>`): «Загальне»
  `general`, «Статуси» `statuses`, «Мітки» `labels`, «Шаблони» `templates`, «Спринти» `sprints`,
  «Доступ» `access` (the guests), «Небезпечна зона» `danger` (archive and delete).
- `.../settings` opens the first section the role may see: «Загальне» for an owner and an admin,
  «Мітки» for a member. The menu marks the chosen section (`aria-current="page"`); a click or Enter
  on an item changes the address, so a copied link opens the same section and back and forward walk
  the sections.
- A guest still gets the not-found screen. A member sees only «Мітки» in the menu. An unknown
  section, and a section the role may not see (`.../settings/statuses` for a member), show the
  not-found screen.
- Each section is a `Card` of `@atrium/ui` titled like its menu item. «Небезпечна зона» has a border
  and a title in the danger colour (both schemes).
- An archived project stays as it is: the sections are read-only, the guests are still managed.
- From 48rem the menu is a vertical list of links beside the card; below it the menu is a select
  «Розділ» above the card, and choosing an option opens that section.
- The tab title is `<section> · Налаштування · <KEY> · Atrium` (the not-found and error titles as on
  every route).
