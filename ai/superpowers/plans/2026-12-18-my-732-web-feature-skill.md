# The web-feature skill: from an empty folder to a checked screen

**Goal:** MY-732. A new feature or screen of the web app goes through the same steps every time,
and they are spread over `ai/rules/react/`, `ai/rules/architecture/web-and-boundaries.md`,
`ai/rules/css.md`, `ai/rules/i18n.md` and the decision records: an agent gathers them from the code
of neighbouring features and misses one or another. A playbook lists the path in order and links
to the rule of each step instead of restating it. Docs only: no code, no spec (no observable
behavior changes).

**Decisions:** none new. The playbook mechanism is `playbooks-in-ai-skills-wrapped-for-claude-code`;
the steps lean on `hooks-return-ispending`, `query-client-defaults`, `events-invalidate-the-cache`,
`config-driven-forms`, `relative-imports-inside-a-feature`.

## Author's answers (task comment, 2026-12-18)

1. The sample to copy is the web part of `saved` (`apps/web/src/features/saved`), the pair of the
   API sample of MY-731. A step it lacks names the neighbouring feature that has it (below).
2. The i18n rule exists (`ai/rules/i18n.md`, MY-728): the skill links to it.
3. The manual check: walk the skill "on paper" over the web part of `saved` and list what the skill
   would miss or where it disagrees with the code. That code is not changed.
4. The merge order of the batch: MY-733 → MY-731 → MY-732; the shared file is
   `ai/skills/README.md`.

## The samples

| Step                          | Where it is                                                           |
| ----------------------------- | --------------------------------------------------------------------- |
| folder, service, queries      | `features/saved` (`savedService`, `saved.queries.ts`)                 |
| optimistic mutation           | `features/saved` (`useSaveTaskMutation`, the `utils/patch-*` helpers) |
| a screen with its states      | `features/saved` (`SavedScreen`, `SavedItemSkeleton`)                 |
| test stubs                    | `features/saved/testing` (`stubSavedApi`, the fixtures)               |
| page, route, title, nav link  | `pages/saved-page`, `app/routes/_account/saved.tsx`, `ACCOUNT_LINKS`  |
| real-time → invalidation      | `features/notifications` (`useNotificationsRealtime`)                 |
| a form over a field array     | `features/labels` (`LABEL_FORM_FIELDS`, `CreateLabelForm`)            |
| an action with a key          | `newTask`: `SHORTCUTS`, `COMMAND_DEFINITIONS`, `useOpenCreateTask`    |
| a help section                | `features/help` (`HELP_SECTIONS`, `content/{uk,en}/board.md`)         |
| a query the router also loads | `features/workspaces` (`loadWorkspace`)                               |

## Design

- `ai/skills/web-feature.md`, `name: web-feature`, a `description` that fires on "a new web feature
  or screen"; the wrapper `.claude/skills/web-feature/SKILL.md` with the same frontmatter and the
  one-line body; a line in `ai/skills/README.md` (only this line: MY-731 and MY-733 add theirs).
- The path in the order of the task: the API part first (`ai/skills/api-endpoint.md`, it lands
  before this one), the folder with role folders and `index.ts`, the test first, `API_ROUTES` and
  `ROUTES`, the service on `BaseService` with the schema of `@atrium/shared`, the queries file and
  `API_QUERY_KEYS`, the hooks and the mutations (optimistic where an in-place edit is), the
  real-time event → invalidation, the page, the route with `head` and `titles.*` in both languages
  and the nav link, the screen with pending, error and empty states on `@atrium/ui`, the form
  through `Form`, the key in `SHORTCUTS` and the palette, the help section, the map row, the check
  in the browser (desktop and 390 px, keyboard and mouse, both schemes).
- Each step names its sample and links to its rule; no rule is restated. A step the feature does
  not need is skipped.
- Size: about the size of the other playbooks (about 60 lines), prose wrapped at 100 columns.

## Steps (each is a commit)

1. This plan.
2. `docs:` the playbook, its wrapper and the index line.

## Verification

`pnpm format:check`; every relative link in `AGENTS.md`, `CLAUDE.md`, the README files and `ai/`
(not `ai/superpowers/`) resolves; the width of the added prose lines (at most 100 columns); a walk
of the skill over the web part of `saved`, the findings in the report.
