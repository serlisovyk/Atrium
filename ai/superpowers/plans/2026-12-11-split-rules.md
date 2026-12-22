# Split the big rules files and the web map into folders

**Goal:** MY-632: a rules file that outgrows the ~150-line limit of `ai/rules/docs.md` becomes a
folder of files by topic with a `README.md`, instead of losing rules; the same for a map over its
limit. No spec: no observable behavior changes. Rules move word for word: only the headings of the
new files and the links change.

## Author's decisions (2026-12-11, final)

- Never cut a rule to fit the limit: split it into files in a folder.
- Split not only `style.md` but every rules file that is over the limit or close to it.

Nothing is left to decide; no stop for approval.

## Layout

A folder is `ai/rules/<name>/`. Its `README.md` keeps the heading and the introduction of the old
file and lists the files, one line each. A new file starts with a `#` heading; the old `##` sections
move whole, with their `##` headings, so no rule is reworded. Each split follows the existing `##`
sections; short neighbours are merged.

| Old file (lines)        | New files (lines, with the heading)                                                                                                                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `style.md` (201)        | `typescript.md` (TypeScript), `general.md` (General), `files-and-names.md` (Files and names), `imports-and-exports.md` (Imports and exports); all under 100                                                          |
| `architecture.md` (195) | `workspace-and-folders.md` (Workspace, Folders and indexes), `api.md` (API layers, Data access, Configuration), `web-and-boundaries.md` (Web layers, Boundaries)                                                     |
| `react.md` (154)        | `server-state.md` (Server state), `forms-and-ui-state.md` (Forms, UI state), `components.md` (Components, Effects, Hooks, Accessibility in components)                                                               |
| `testing.md` (143)      | `tdd-and-kinds.md` (TDD, Kinds of tests), `what-to-test.md` (What to test, What not to test by default), `structure-and-mocking.md` (Structure, Coverage, Mocking)                                                   |
| `security.md` (139)     | `isolation-and-realtime.md` (Isolation, Real-time, Workspace routes), `invites-admin-roles.md` (Invite links, Server admin, Roles), `auth-and-input.md` (Auth, Secrets, Logs, Input and origin, Proposed, not built) |

Maps: `ai/map/web.md` is 9 KB, over the 8 KB limit, so it becomes `ai/map/web/`: `README.md`
(heading and intro), `folders.md` (the folder table), `app.md` (real-time, routes, scripts, layout,
titles), `features.md` (the feature bullets, sidebars, account, shortcuts). `ai/map/api.md` (7.9 KB,
70 lines) and `ai/map/packages.md` are within the limit: `api.md` is reported as close, not split.

`ai/rules/docs.md` gets the rule: a rules file or a map that outgrows its limit becomes a folder of
files by topic with a `README.md`; the limit applies to each file, and a rule is never dropped to
fit it. A decision record states why the folders exist.

## Link sweep

Every live link to a moved path changes in the same commit as the move: `AGENTS.md`, `CLAUDE.md`,
`ai/workflow.md`, `ai/prompts/`, `ai/map.md`, `ai/map/`, `ai/linear-task-template.md`,
`ai/decisions/`, `ai/skills/`, the other rules and any code comment or config. A reference to a
whole rules area points to the folder (`ai/rules/style/`); a bare `style.md` becomes `style/`.
`ai/superpowers/` is history and stays.

## Checks

- `wc -l`: no file in `ai/rules/` over ~150 lines; no map over its limit.
- Per old file: concatenate the new files in README order, drop the new headings, normalise the rule
  paths (`ai/rules/<name>.md`, `<name>/`) to one token, `diff` against the old file normalised the
  same way.
- `grep` for the old paths outside `ai/superpowers/` finds nothing.
- `pnpm format:check` and `pnpm lint`.

## Commits

1. This plan.
2. `style`, 3. `architecture`, 4. `react`, 5. `testing`, 6. `security`: the move plus the links to
   that file.
3. The rule in `docs.md` and the decision record.
4. The web map.
