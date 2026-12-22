# Labels in the web app

**Goal:** MY-520: the label chip, the «Мітки» section of the project settings, the labels on the
board card and the wording of the create project dialog. Behavior: the spec of the same name. The
API is merged (MY-517); no change to `apps/api` or `packages/shared`.

## Author's decisions (2026-12-09, final)

- The issue is split: the label picker of the task dialog (and its tests) is MY-611, not built here.
- The palette is the one of the statuses (`STATUS_COLOR`, `--color-status-*`); no new colour.
- The chip is a small component of `packages/ui`: a coloured dot and the name in the base text
  colour on a neutral background; a test checks its contrast in both themes.
- The settings page opens for a member, who sees only «Мітки»; the other sections stay owner and
  admin; a guest has no settings. The route guard and the gear change accordingly.
- Board card: up to two labels and «+N», a long name is cut, the full list is in a tooltip.
- No task list or table view: labels in a table come with MY-522.
- The create project dialog has no checkbox; the field is renamed «Скопіювати статуси та мітки з
  проєкту».
- Done when: a label is attached to `WEB-3` with an API request and seen on the card in both themes.

Nothing is left to decide in the plan; no stop for approval.

## Choices made in this plan

- **`LabelChip` in `packages/ui`** (`label-chip`): props `name` and `color`, the colour is a union
  of the eight palette keys declared in `ui` (it knows no `@atrium/shared`). Dot per `data-color` on
  the tokens of the statuses; text `--color-text` on `--color-surface-sunken`. `tokens.spec.ts`
  reads the chip's CSS module and checks that pair at 4.5:1 in both schemes.
- **A feature of its own, `features/labels`**, as `features/statuses` is: service, queries
  (`useLabelsQuery` and the three mutations), the section, its dialogs. It reuses
  `STATUS_COLOR_OPTIONS` (exported from `statuses`) for the colour select, and the icon button of
  the status rows, which moves to `shared/components` as `ActionButton` first so there is one copy.
  `labels` imports `projects`, `workspaces` and `statuses`; the board imports `labels`; none of them
  imports back.
- **Realtime:** a second subscription group in `useProjectRealtime`, `LABEL_ROOM_SUBSCRIPTIONS`,
  whose handler invalidates only `API_QUERY_KEYS.projectLabels` (a task that holds the label is
  refreshed by the `project:resync` and `task:*` events the API sends). Mutations invalidate labels
  and, on delete, the tasks (the board is under that key).
- **Board:** `useBoard` reads `useLabelsQuery` next to the members; `groupBoard` resolves `labelIds`
  to `labels` on each `BoardCardData`, like the assignee. The chips line is `BoardCardLabels`; the
  tooltip is the `ui` `Tooltip`, the line sits above the card's stretched link
  (`position: relative`), so a click on it does not open the task.
- **Access:** `EDITOR_ROLES` (owner, admin, member) next to `MANAGER_ROLES` in `workspaces`;
  `requireWorkspaceEditor` for the route, `WorkspaceEditorGuard` for the page,
  `WorkspaceManagerOnly` (renders its children for a manager) around the two groups of manager
  sections; `ProjectSettingsLink` uses `EDITOR_ROLES`.
- **Create project:** only the text of `projects.fields.copyStatusesFrom` changes.
- **Test stub:** `stubLabelsApi` (`features/labels/testing`) keeps a mutable list over
  `stubTasksApi`, checks the unique name case-insensitively and answers `NAME_TAKEN`.

## Shared files

Locale files `uk` / `en`, `ui` index, `ai/map/web.md`, `ai/map/packages.md`, `README.md`, the
settings gear (`ProjectSettingsLink` only, the header is untouched), `PROJECT_ROOM_SUBSCRIPTIONS`
file: small additive edits.

## Tasks

Commits on `my-520-web-labels`; each with its tests written first and seen red.

1. **Docs.** This plan and the spec (`docs:`).
2. **Chip.** Test first: the chip renders the name and the dot colour; its text pair passes 4.5:1 in
   both schemes (`feat:`).
3. **Shared action button.** The icon button of the status rows moves to `shared/components`
   (`refactor:`).
4. **Access.** Test first: a member opens the settings and sees only «Мітки», a guest gets
   not-found, the gear shows for a member (`feat:`).
5. **The list.** Test first: chips in order, skeleton, load error, empty, archived note; service,
   queries, realtime (`feat:`).
6. **Add and edit.** Test first: dialogs, validation, request bodies, `NAME_TAKEN` at the field
   (`feat:`).
7. **Delete.** Test first: confirm sends the delete, cancel does not, a failure is an alert
   (`feat:`).
8. **Board card.** Test first: up to two chips, «+N», tooltip text, none when empty, unknown id
   skipped (`feat:`).
9. **Copy wording.** Test first: the select has the new name (`feat:`).
10. **Docs.** `ai/map/web.md`, `ai/map/packages.md`, `README.md` (`docs:`).

## Verification

The checks of `AGENTS.md`, and the browser on a throwaway API as owner and as member: create `bug`
(red), rename, recolour, delete; attach `bug` to `WEB-3` by `PATCH` with `labelIds`; the card shows
it in both themes; a second tab sees the change; desktop and 390 px, keyboard and mouse. A guest has
no gear and gets not-found.
