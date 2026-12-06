# The repo map is split by area

Date: 2026-12-06 · Status: accepted

## Context

`ai/map.md` was one file for the whole monorepo with a limit of 150 lines and 12 KB, and it sat at
the limit: trimming it cut useful lines, and every task edited it, so parallel branches conflicted
on it. Its Endpoints table retold the generated OpenAPI document. Later phases add modules, routes
and the `apps/collab` server.

## Decision

- `ai/map.md` is an index: the repo root files, the packages with a link to their map, path aliases,
  environment, what the project does not have. A map per area lives in `ai/map/` (`api.md`,
  `web.md`, `packages.md`); a new area is a new file, linked from the index.
- Each file has its own limit in `ai/rules/docs.md`: the index 100 lines and 6 KB, an area map 120
  lines and 8 KB. A task edits the map of the area it changes.
- Routes are not listed with codes or roles: the API map names the routes of a module in its row and
  points to OpenAPI (`/docs`, `/openapi.json`), the one home of paths, bodies, codes and roles.

## Consequences

- A task that touches one area rarely conflicts with a task in another on the maps.
- An agent reads the index and one area map, not the whole repo map.
- Rejected: one map with a larger limit (it regrows into the same problem), a map per package
  (`shared` and `ui` are small), a `METHOD path` list per module (a second copy of OpenAPI that goes
  stale), and no routes in the module rows (an agent would open a controller to find out).
