---
name: self-review
description: Review the whole diff of a task branch line by line before it is handed over. Use at the self-review step of a task: the agent that implemented it, and the orchestrator of a batch.
---

# Self-review of a task branch

A pass by whoever implements, before the report: a subagent of a batch, or the session itself when
it works alone. In a batch the orchestrator walks it again over the whole branch and stays the gate.
Read `git diff main...HEAD` whole, line by line, and `git log --stat main..HEAD` for the layout of
the commits, not the commit messages. This list holds only what the rules do not catch by
themselves.

1. **The gate first.** Walk `ai/rules/definition-of-done.md` and the rules of every area the diff
   touches (`ai/rules/`, the folder `README.md` lists them). A hit is a finding; do not restate the
   rule here.
2. **Isolation.** A stranger's record answers `404` and a test says so; a new query is scoped by the
   auth context (`ai/rules/security/isolation-and-realtime.md`).
3. **Real-time.** The event leaves after the commit, not inside the transaction; the web invalidates
   the right key of `API_QUERY_KEYS`, not a neighbour's; lost access closes the room
   (`revokeWorkspaceAccess`, `revokeProjectAccess`). A side effect after a write (an event, a
   notification, a mention) does not turn a saved write into an error answer: it is not awaited in
   the request, or its failure is caught and logged.
4. **Contract.** Every response, the error envelope included, is declared for OpenAPI; each new
   error code has a translation in both languages.
5. **Screens.** Pending, error and empty states of every screen that reads data; keyboard path and
   focus order; a pointer action has its key and command (`ai/rules/react/components.md`).
6. **Texts.** Every new text exists in both locales, as does the `uk` / `en` help section if the
   behavior it describes changed; a new route has its tab title; see `ai/rules/i18n.md`.
7. **Data.** A migration was run on an empty database and on one with data and follows
   `ai/rules/database.md` (no query in a loop, paginated lists, indexes).
8. **API style.** The import order of the API (decision `api-import-order-utils-after-swagger`) and
   the owner services: a module reads another module's data through its service, not its tables.
   Then one line per rule:
   - the files and the repository of a module, a `select` or an `orderBy` inline that is not
     unfolded into a scalar, a row type typed by hand over a `select` instead of `GetPayload`
     (`ai/rules/architecture/api-modules.md`); a raw statement outside `*.sql.ts`;
   - the group order of a `*.constants.ts`, a file over ~300 lines (a service or a repository splits
     by scenario, utils by meaning), a swagger constant a second module uses
     (`ai/rules/style/files-and-names.md`);
   - a helper or a literal in an API spec that `tests/support` has or two specs need (`seedTeam`,
     `createTestApp`, `errorCodeOf`, `PROJECT_KEY`, `TEAM_SLUG`), a module-level `let teamId`
     (`ai/rules/testing/tdd-and-kinds.md`); a path typed in an API spec or a wrapper over supertest
     instead of `API_ROUTES` and `api` (`ai/rules/testing/structure-and-mocking.md`);
   - a new constant, util or file in `apps/api/src/shared` that has one owner (several areas must
     use it);
   - a `*.types.ts` or a constant in `shared/utils/` (each role has its folder: `constants/`,
     `types/`, `utils/`);
   - a new util or constant written without a search for a twin in `shared/utils` and the owning
     module;
   - a sub-feature with a route prefix or a provider of its own lying among the files of its parent,
     or a controller of one endpoint beside another of the same tag and module
     (`ai/rules/architecture/api.md`, one folder per feature);
   - an export of an `index.ts` that nothing outside its folder imports (grep the name in `src` and
     `tests`);
   - a default for an env variable in `common/config` (`.default(`, a `DEFAULT_*` constant);
   - a `.then` chain where `await` works, an `await` inside `&&` / `||` / `??`, a string or `{}`
     inline where a constant names it, a comparison with a string literal (`source === 'request'`: a
     constant);
   - a name of whole words, a query parameter too (`searchTerm`, never `q`)
     (`ai/rules/style/files-and-names.md`);
   - a controller with a branch or a wrapped response; one method serving two scenarios (a repeated
     argument is the sign: `createOwnLink(userId)` next to `createLink(adminId, userId)`, not
     `createLink(id, id)`); a Prisma `where` across a module border
     (`ai/rules/architecture/api.md`);
   - the field order of a model (`ai/rules/database.md`); a model or relation of the schema without
     its config and its row in the fake Prisma (`ai/rules/testing/structure-and-mocking.md`);
   - a `filter` / `find` inside a `map` over another collection (group it first: `Map.groupBy`), a
     `(await a) ?? (await b)`;
   - a `do…while`, a `for (let i …)`, a library options object with a lambda that holds logic
     instead of forwarding to a named function (`ai/rules/style/general.md`).

   ESLint already catches the method names of both layers, an inline object type, an `interface`, a
   constant, a schema or a helper outside its own file, and an `else` without braces: do not read
   for those.

9. **Size.** The web bundle stays inside the budget of `.size-limit.json`; `pnpm size` after
   `pnpm build`.
10. **Scope.** Nothing from `ai/rules/scope.md`, no rewrite of working code that the task did not
    need, no file outside the task.
11. **Docs.** What the change made wrong is fixed and nothing else (`ai/rules/docs.md`): map, rules,
    playbooks, relative links, the size limits. They sit in their own `docs:` commit after the code
    commits (`ai/rules/git.md`): check `git log --stat main..HEAD`, no `README.md` or `ai/` file in
    a `feat:`, `fix:` or `refactor:` commit.
12. **Comments.** No comment in the diff, tests and `tests/support` included. Casts and
    `@ts-expect-error` are checked by ESLint.
13. **Imports.** The import order in every package, not only the API
    (`ai/rules/style/imports-and-exports.md`).
14. **Width.** A line in `ai/` is no wider than its neighbours, at most 100 characters.
15. **Generated files.** A generated file in the diff (`route-tree.gen.ts`) is the generator's
    output as it is: no Prettier, no hand edit; `pnpm build` leaves `git status` empty.
16. **One fact, one home.** A fact lives in one doc; a skill points to the rule
    (`ai/rules/docs.md`).

## Gaps of the check

Name each of these in the report if it is true; a green run does not cover them:

- the build and tests pass, but an endpoint was not called by hand with curl, errors included
  (`ai/rules/testing/manual-api-check.md`);
- the UI was not opened at 390 px, in the dark scheme, or with the keyboard;
- an API change did not run the integration suite (`ai/rules/testing/tdd-and-kinds.md`).

## Report

Per area: what was checked, what was found, and for each finding either the fix (a `--fixup` into
the commit it corrects, then autosquash) or why it stays. A finding with no answer is not done.
