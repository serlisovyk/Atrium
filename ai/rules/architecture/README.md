# Architecture Rules

The repo maps (`ai/map.md`, `ai/map/`) say where every package and folder lives and what is still
planned; this file says who may depend on whom. `ai/rules/api.md` covers validation, errors and
responses, `ai/rules/database.md` migrations and queries, `ai/rules/react/` components and server
state, `ai/rules/security/` isolation and secrets. Why the repo has this shape: decisions
`monorepo-with-backend-inside` and `zod-schemas-in-shared-package`.

## Files

- [Architecture: workspace and folders](workspace-and-folders.md): the packages and who depends on
  whom, folders and indexes.
- [Architecture: the API](api.md): the layers of apps/api, data access and its owner modules,
  optimistic locking.
- [Architecture: the API internal events](api-events.md): the bus, event names and payloads,
  listeners.
- [Architecture: the API configuration](api-config.md): the env schema, `getEnv`, no defaults,
  `.env.sample`.
- [Architecture: the API module](api-modules.md): the files of a module, the repository per module,
  method names, the `select`.
- [Architecture: the web app and boundaries](web-and-boundaries.md): the layers of apps/web, the
  boundaries between parts.
