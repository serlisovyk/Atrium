# Statuses hint in the create-project dialog

**Goal:** MY-655. Behavior is in `../specs/2026-12-12-my-655-project-statuses-hint.md`.

**Decisions:** `config-driven-forms` (a form is a field array; a feature never watches fields
itself).

## Author's answers (issue, 2026-12-12)

1. Texts: the field «Статуси й мітки» / «Statuses and labels»; the default option «Стандартні» /
   «Default»; the others «Як у проєкті …» / «Same as project …».
2. The default list comes from `DEFAULT_STATUSES` of `packages/shared` (MY-654) in the interface
   language, plus «без міток».
3. The chosen project's statuses and labels come from the existing `useStatusesQuery`
   (`features/tasks`) and `useLabelsQuery` (`features/labels`) when it is chosen; no new endpoints.

## Choices made in this plan

- **Boundaries.** Both hooks are exported from the public `index.ts` of their features, and
  `features/projects` already imports `features/tasks` that way; neither feature imports `projects`
  outside its tests, so there is no cycle. No rule is bent.
- **Dynamic hint.** The hint depends on the value of a field, and the rule says a feature never
  watches fields. So `shared/forms` learns it: `FormFieldBaseConfig.hintComponent`, a component that
  gets the field's current `value`; `FormField` reads the value with `useWatch` and renders the
  component as the hint. `SelectField` of `@atrium/ui` takes a `ReactNode` hint (it only places it).
- **The component.** `ProjectSourceHint` in `features/projects/components`: the default value
  renders `DefaultStatusesHint` (language from `getCurrentLanguage(i18n.language)`), any other
  `ProjectStatusesHint` (two queries by the workspace slug and the chosen key; it mounts only when
  chosen, so nothing loads before).
- Status names are joined with commas; the label count uses «Міток: {{count}}» (the project has no
  plural forms).

## Changes

- `packages/ui`: `SelectField` hint type.
- `apps/web/src/shared/forms`: `hintComponent` in the field config, `FormField`.
- `apps/web/src/features/projects`: hint components, `buildCreateProjectFields` (texts of the
  options, the hint), i18n strings.
- Docs: `ai/rules/react/forms-and-ui-state.md` (the new field option), `ai/map/web/features.md` (the
  create dialog line).

## Tests (first, seen red)

- `pages/projects-page/projects-page.spec.tsx`: the hint of the default option lists the Ukrainian
  statuses and «без міток»; choosing a project shows its statuses and label count (loading first); a
  failure says so; the options read «Як у проєкті ...».
- The English texts through the language switch in one test.

## Verification

The six commands of `AGENTS.md`; by hand in the browser on an own server (desktop and 390 px,
keyboard and mouse, light and dark, both languages): the default hint, another project, loading,
create and compare with the hint.
