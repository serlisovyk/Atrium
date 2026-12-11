# Architecture: the web app and boundaries

## Web layers (`apps/web`)

The web app is feature-first. Imports point one way: `app` → `pages` → `features` → `shared`.

| Layer                  | Owns                                                         | Must not                           |
| ---------------------- | ------------------------------------------------------------ | ---------------------------------- |
| `src/main.tsx`         | mounting the app                                             | hold components or logic           |
| `src/app/`             | the app composition: `App`, providers, routes, router tests  | hold a feature's logic             |
| `src/app/layout/`      | the app shell: header, sidebar                               | hold a feature's logic             |
| `src/pages/`           | the pages the routes render, assembled from features         | hold a feature's logic             |
| `src/features/<name>/` | one feature: its service, queries, components, styles, tests | reach into another feature's files |
| `src/shared/`          | what several features use: api, session, forms, i18n, utils  | import from `features/` or `app/`  |

- `features/` holds features only: the app shell is `app/layout/`, pages are `src/pages/`. The
  components of `app/layout/` sit in its `components/` and carry no `app` prefix (`header/`,
  `sidebar/`); the root component is `app/app.tsx`, beside `providers.tsx` and `router.ts`.
- A route renders a page, a page composes the components of features and holds no logic of its own;
  a feature exports what a page needs, never the page itself.
- A feature's public entry is its `index.ts`: `app`, `pages` and other features import only from it.
- Inside a feature, data flows one way: service → queries → component. The service makes the request
  and validates the answer, the queries file holds the hooks over TanStack Query, a component renders
  what they return (`ai/rules/react.md`).
- Something two features need moves to `src/shared/`; a feature never copies it.
- `shared/api` is the HTTP transport (axios instance, `BaseService`, refresh, `parseApiError`);
  `shared/session` holds the access token store. `api` imports `session`, never the other way.

## Boundaries

- No `try/catch` in a controller or a service unless it has a real local recovery path; errors travel
  to the error filter.
- The API can be assembled without listening on a port, so the tests drive it in-process.
- Only test helpers wipe tables, and only in a database they were pointed at explicitly.
- No global mutable state on the web outside the query cache, the small UI stores and the access
  token of `shared/session`.
- No new layer, abstraction or pattern from `ai/rules/scope.md` without an explicit request.
