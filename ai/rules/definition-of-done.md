# Definition of Done

A change is done when all of the following hold. Use it as the gate before handing a change over for
approval.

## Code

- New code follows `ai/rules/architecture/`, `ai/rules/style/` and the rules of its area (`api.md`,
  `security/`, `react/`, `css.md`): the package and layer that own it, aliases and no `../`, no
  `any`, no `as`, kebab-case files with a role suffix, named exports, one component per file.
- An app imports nothing from another app; a contract both sides use lives in `packages/shared`.
- Env variables only through `config/`.
- No comments in code; styles only through tokens and CSS Modules.
- Stale code, schemas, classes, constants and messages left behind by the change are removed.
- Nothing from `ai/rules/scope.md` slipped in.

## API and database

- Every endpoint validates its input with a zod schema from `@atrium/shared` and declares its
  response schemas for OpenAPI.
- Errors are NestJS HTTP exceptions answered in the error envelope; no secret, token or password in
  a response or a log.
- Every query on user or workspace data is filtered by the auth context; another user's record
  answers `404`.
- A module that adds or changes endpoints adds or changes its MCP tools (`<module>.mcp.ts`, its
  decorators in `<module>.tools.ts`) in the same change; what never goes through MCP is in decision
  `mcp-endpoint`.
- A schema change comes with its Prisma migration, committed in the same change; the migration runs
  on an empty database and on one with data.
- The migrations and the queries of the change follow `ai/rules/database.md`: no query in a loop,
  every list paginated, an index under every new foreign key and filter.

## Web

- A component never calls `fetch` or axios; server data lives in TanStack Query and is validated by
  the feature's service.
- Every screen that reads data renders its pending, error and empty states.
- No manual `useMemo`, `useCallback` or `memo`.

## Tests

- The change was test-driven (`ai/rules/testing/`): its test was written first and committed with
  its code, and a bug fix started with a test that reproduces the bug.
- New or changed behavior has a test that fails without the change; a module with user or workspace
  data has its isolation test.
- `pnpm test` is green without a database, and no test was changed, skipped or deleted only to make
  it pass.

## Accessibility (web)

- Controls are real elements with an accessible name; one `h1` per screen, no skipped heading
  levels.
- Everything works from the keyboard and the focus ring shows on `focus-visible` in both themes.
- Text contrast is at least 4.5:1, controls and borders at least 3:1, in both themes.
- The layout works from 320 px wide to desktop with no horizontal scroll and is checked at 390 px;
  motion respects `prefers-reduced-motion`.

## Docs (in the same change, within `ai/rules/docs.md`)

- The README of its area (an app's or a package's own, the root `README.md` for the overview and the
  root scripts): a short line, only if what a user sees, setup, scripts, env or the structure
  changed.
- `ai/map.md` and `ai/map/`: the map of the area, only if a package, module, folder, route, env
  variable, script or tooling file was added, renamed or removed; a _planned_ mark is replaced by
  what was built.
- `ai/rules/*`, `ai/skills/*`: only if the change reshaped a pattern.
- `ai/decisions/`: a new dated record if the change meets the criteria in its `README.md`.
- Every relative link in the docs still resolves.
- A change to behavior that the help describes, or a new module, updates its help section
  (`features/help/content/{uk,en}`) in the same change.

## Verification

- Every check listed under "Verification" in `AGENTS.md` passes.
- A change to an endpoint, a schema or an error was called by hand against a running server, error
  cases included: green tests do not prove it works.
- A change to the web app was used in the browser at desktop width and at 390 px, with keyboard and
  mouse, in both themes, not just built.
- Reported: what changed, which commands were run, whether they passed, and anything that could not
  be verified. Never claim a check passed unless the command was run and passed.

## Commits

- Logical commits, Conventional Commits in English without a scope, specific (never `update` or
  `changes`).
- `git status` and `git diff` inspected before each commit; the pre-commit hook is never bypassed.

## Report

The hand-over message, in Russian (it is chat, not a file):

- **what was done**: a short plain-language list, point by point, readable without opening the diff
  or the plan;
- branch (and worktree path, if any) and the commit list, what each commit does;
- verification output: which chain passed last and on which commit, which endpoints were called by
  hand and with what result, and what was checked by hand in the browser (desktop and 390 px);
- self-review findings and what was done about each (the line «Самопроверка: что нашёл и исправил»);
- anything deliberately left out of scope.
