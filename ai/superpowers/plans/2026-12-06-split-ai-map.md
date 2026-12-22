# Map of ai/ by area

**Goal:** MY-462: `ai/map.md` becomes a short index and each area gets its own map in `ai/map/`, so
a task that adds a module, a screen or a component edits one small file and the limits stop biting.
Docs only, no code, so no spec.

## Why

`ai/map.md` is at its 12 KB limit and stages 3 to 6 add modules, routes and endpoints. Trimming cuts
useful lines, and the Endpoints section (about 2 KB) retells OpenAPI.

## Check of the Endpoints section against OpenAPI

Every route listed in the map has a controller method with a `*.swagger.ts` decorator set (44
`Docs()` uses over 38 routes; no route is undocumented). The descriptions in `*.swagger.ts` carry
summary, who may call (`Only the owner`, `owner or admin`, `Only the server admin`), the response
codes and their causes; `tests/e2e/*/openapi.e2e.spec.ts` (account, auth, password-reset) and the
system, audit and workspace-audit specs read the generated document. Found:

- Paths, bodies, status codes, who may call: in OpenAPI already, so the section goes.
- Not in OpenAPI: where the document lives (`GET /docs` is Swagger UI, `/openapi.json` the document;
  constants `SWAGGER_DOCS_PATH`, `OPENAPI_DOCUMENT_PATH`). It stays in the API map in one line.
- Who may call a route is also guarded in code and described by `ai/rules/security.md` (isolation)
  and by the module rows (`@ServerAdmin()`, `@WorkspaceMember(...roles)`); the API map keeps the
  guard name in the module row, the roles per route stay in OpenAPI.

## Choices made in this plan

The author confirmed choices 1 to 5 as recommended (2026-12-06); the alternatives are the rejected
ones.

1. **Area files.** `ai/map/api.md`, `ai/map/web.md`, `ai/map/packages.md` (`shared` and `ui`), as
   the issue says. Alternatives: `shared.md` and `ui.md` apart (each map is tiny today, a file per
   package is more to open); `repo.md` for the root tooling (keeps the index smaller but one more
   hop for the most read facts). A new area is a new file (`collab.md` in phase 5), linked from the
   index.
2. **The index** (`ai/map.md`): repo root files, the packages table with a link per row, path
   aliases, environment, "Not in this project", and the list of area maps. Alternative: env
   variables in `ai/map/api.md` with the web `API_URL` in `web.md` (more local, but `ai/rules/` and
   the README point to env as a cross-cutting fact, so it stays in the index).
3. **Limits** in `ai/rules/docs.md`: the index at most 100 lines and 6 KB, an area map at most 120
   lines and 8 KB; the per-item and per-cell limits stay. Alternatives: the old 150 lines and 12 KB
   per file (no pressure, the maps would regrow into the same problem); 80 lines and 5 KB (too tight
   for `api.md`, which holds 20 module rows). Today's sizes (new files): index about 55 lines,
   `api.md` about 50, `web.md` about 35, `packages.md` about 30.
4. **Rule for a task.** "A task edits the map of the area it changes, and the index only when a
   package or a repo-level file changes", in `ai/rules/docs.md`, `ai/workflow.md` and the checklist
   line of `ai/linear-task-template.md`.
5. **An endpoint line in the API map.** The module row names the routes without codes or roles:
   `` `src/modules/workspaces/` | `POST`, `GET` list, `GET`, `PATCH`, `DELETE` `:slug`, `transfer`, `audit`; `@WorkspaceMember` ``,
   and one line under the table says that paths, bodies, codes and roles are in OpenAPI (`/docs`,
   `/openapi.json`). Alternatives: a `METHOD path` list per module (exact, but it is again a copy of
   OpenAPI that rots); no routes at all in the rows, only the module purpose (smallest, but an agent
   then opens a controller to learn whether a route exists).
6. **Decision record** `2026-12-06-map-split-by-area.md`: the map is split by area, each file has
   its own limit, endpoints live in OpenAPI only. Added to the records index.

## Old section to new home

| Old section                                      | New home                                        |
| ------------------------------------------------ | ----------------------------------------------- |
| intro line and the _planned_ rule                | `ai/map.md` (the planned mark rule is kept)     |
| Repo                                             | `ai/map.md`                                     |
| Packages                                         | `ai/map.md`, each row links the area map        |
| Shared package                                   | `ai/map/packages.md`                            |
| UI package                                       | `ai/map/packages.md`                            |
| API (table, scripts, `.env` read, `postinstall`) | `ai/map/api.md`                                 |
| Web app (table, routes, scripts)                 | `ai/map/web.md`                                 |
| Endpoints (table)                                | OpenAPI; the docs paths line in `ai/map/api.md` |
| Path aliases                                     | `ai/map.md`                                     |
| Environment                                      | `ai/map.md`                                     |
| Not in this project                              | `ai/map.md`                                     |

## Layout

- `ai/map.md`, `ai/map/api.md`, `ai/map/web.md`, `ai/map/packages.md`.
- `ai/rules/docs.md`: limits per file, the area rule; `ai/workflow.md`,
  `ai/linear-task-template.md`.
- References to `ai/map.md` in `AGENTS.md`, `CLAUDE.md`, `README.md`, `ai/decisions/README.md`,
  `ai/prompts/*`, `ai/rules/{architecture,definition-of-done,docs,security,style}.md` say "the map
  of the area" where they mean a lookup in an area (found with grep; `ai/superpowers/` archives
  stay).
- `ai/decisions/2026-12-06-map-split-by-area.md` and its index line; this plan's index line.

## Tasks

Commits on `my-462-split-ai-map`.

1. **Plan.** This plan and its index line (`docs:`).
2. **Split.** The four map files, the limits and the rule in `ai/rules/docs.md`, every reference,
   the decision record (`docs:`). Sizes measured as stored in git.

## Verification

`pnpm format:check` and `pnpm lint`; grep finds no reference to a removed section of the old map; a
fact-by-fact comparison of the old map against the new files (table in the report). Build and tests
do not apply to a docs-only change.
