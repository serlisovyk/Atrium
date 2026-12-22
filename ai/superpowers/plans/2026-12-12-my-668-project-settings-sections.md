# Project settings: sections menu and cards

**Goal:** MY-668. Behavior is in `../specs/2026-12-12-my-668-project-settings-sections.md`. No
change to the API, to `packages/shared` or to `packages/ui`.

**Decisions:** `own-components-and-css-modules`.

## Author's answers (issue, 2026-12-12)

- One route `projects/$key/settings/$section`; the section is checked against the list, an unknown
  one is not found. Plain `settings` opens «Загальне». A section the role may not see is not found
  too.
- The card is `Card` of `packages/ui`; «Небезпечна зона» gets the danger border and title from the
  CSS of the feature, `packages/ui` stays as it is.
- 390 px: a select of the sections above the card instead of the menu.

## Choices made in this plan

- **One route file with an optional parameter**, `settings.{-$section}.tsx` (path
  `settings/{-$section}`): `settings` and `settings/<id>` are one route, so the loader and the head
  are written once. `ROUTES.PROJECT_SETTINGS` takes the new path; the gear link passes no `section`.
- **The list of sections is data** in `features/projects` (`PROJECT_SETTINGS_SECTIONS`: `id`,
  `labelKey`, `isManagerOnly`), in page order. The menu labels and the card titles share one text,
  the existing keys (`statuses.title`, `labels.title`, …); `projects.guests.title` becomes «Доступ»
  and `projects.archiveSection.title` «Небезпечна зона».
- **Utils of `features/projects`:** `getProjectSettingsSections(role)` (the sections the role sees),
  `findProjectSettingsSection(role, sectionId)` (no id: the first of them; none: `undefined`) and
  `requireProjectSettingsSection(workspace, sectionId)` (throws `notFound()`, returns the section),
  like `requireWorkspaceEditor`. The loader returns the section; `useProjectSettingsSection` reads
  it, and `head` takes its label for the tab title. The loader runs on every section change and
  reloads the workspace (`loadWorkspace`, as before): one small request, and the role is fresh.
- **A plain `settings` shows the first section of the role**, so a member never lands on a not-found
  page by the gear link (an explicit hidden section is not found, as decided).
- **The page picks the component** of the chosen section from a record in its own `constants/`
  (`Record<ProjectSettingsSectionId, ComponentType>`): the sections live in four features, only a
  page may compose them. Each section component stops drawing its own `<section>` + heading and
  renders `Card` instead; the module files of the sections lose `.section` and `.title`.
- **Components of `features/projects`:** `ProjectSettingsMenu` chooses between
  `ProjectSettingsLinks` (a `<nav>` list of `Link`s, from 48rem, `useMediaQuery`) and
  `ProjectSettingsSelect` (`SelectField`, `onChange` navigates). The danger styling is a
  `ProjectArchiveSection` wrapper class that colours `section` and its `h2` (the `Card` takes no
  class).
- **Locale keys:** `projects.settings.menuLabel` «Розділи» (the `<nav>` name) and
  `projects.settings.sectionSelect` «Розділ» (the select label), in both locales; the tab title uses
  `titles.settings` as the context.

## Changes

- `features/projects`: constants, types, utils, hook, `ProjectSettingsMenu` (+ links, select),
  `Card` in `ProjectDetailsSection`, `ProjectSprintsSection`, `ProjectGuestsSection`,
  `ProjectArchiveSection`; `Card` in `ProjectStatusesSection` (`features/statuses`),
  `ProjectLabelsSection` (`features/labels`), `ProjectTaskTemplatesSection`
  (`features/task-templates`).
- `app/routes`: `settings.tsx` becomes `settings.{-$section}.tsx`; `route-tree.gen.ts` is
  regenerated.
- `pages/project-settings-page`: menu, the chosen section, layout; its constants.
- Tests (first): the page spec (default section, each address, unknown and hidden section, member
  and guest, archived project, narrow select, keyboard), the tab title, the utils; the specs of the
  sections follow the one-card layout.
- Docs: `ai/map/web/features/projects.md` and the routes line of `ai/map/web/app.md`; the settings
  sentence of `README.md` only if it is now wrong.

## Verification

Repo checks; in the browser: owner (menu, each section by click and keyboard, shared link, back and
forward), member (only «Мітки»), an archived project, an unknown section, desktop width and 390 px,
both schemes.
