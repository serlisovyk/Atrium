# Scope Rules

Atrium is one product built by one developer in phases. Grow it by what the current phase needs:
four finished modules are better than six at 60%. The design spec in `ai/superpowers/specs/` lists
the phases, the non-goals and the anti-goals.

## Do Not Add Without Explicit Request

- A server-rendering framework or server components (decision `vite-react-spa-over-nextjs`)
- A backend-as-a-service for data, auth, real-time or collaboration (decision
  `monorepo-with-backend-inside`)
- GraphQL, tRPC or another API style next to REST (decision `rest-and-openapi`)
- An auth service (decision `own-jwt-auth`) or an auth library other than Passport (decision
  `passport-strategies`); OAuth providers other than GitHub and Google in their backlog stage; SSO
  or corporate identity providers
- A utility CSS framework, a UI kit, a CSS preprocessor or CSS-in-JS (decision
  `own-components-and-css-modules`)
- A second validation library next to zod (`class-validator`, Yup); a second ORM or a query builder
  next to Prisma; a generic CRUD repository, a repository exported to another module
- A global store for server data, or another server-state library next to TanStack Query
- A WYSIWYG editor (decision `markdown-first-editor`); a solver library for the planner (decision
  `hand-written-planner-algorithm`)
- A task runner on top of pnpm (Nx, Turborepo, Lerna), a second package manager's lockfile
- Offline mode or local-first storage, a mobile app, WebRTC of our own
- External calendar sync, billing; AI features other than the MCP server stage; a public demo
  deployment before phase 6
- A broad end-to-end suite beyond the listed flows (`ai/rules/testing/`)
- Microservices; a new app or package the design spec does not name

## Phases

- A task builds what its phase needs. A feature of a later phase is not started "while we are here":
  it gets its own issue in its own milestone.
- A phase closes only when it can be shown. Do not leave the product in a state where nothing works
  because everything is in progress.
- A module reuses the shared base (layout, auth, utilities, components). A second copy of something
  that exists is a bug, not a shortcut.

## Dependencies

- Tooling lives in the root `package.json`; a package declares only what it imports itself.
- The libraries of the stack table in `AGENTS.md` are in scope for the task that needs them. A row
  marked _(proposed)_ there is confirmed with the author in that task's plan first.
- Another dependency needs the author's explicit yes and, if it is a lasting choice, a decision
  record. Prefer what the platform already has: `fetch`, `crypto`, `<dialog>`, the Popover API.

## Budgets

- The size budgets of the web bundle in `.size-limit.json` change on purpose: raising one is a
  separate line of the commit message with its reason, never a quiet edit of the number. A page that
  lands in the entry chunk is the fault to fix, not the limit (decision
  `bundle-budget-entry-and-route-chunks`).

## Prefer

- Small incremental changes, one module or feature at a time
- Clear boundaries and explicit wiring
- The framework's own mechanisms (NestJS modules, guards, filters and pipes; TanStack Query's cache)
  over hand-rolled ones
- Direct, readable Prisma queries
- Focused helpers with tests when behavior is non-trivial

## Tradeoffs

- If a feature is not in the current phase, do not implement it just in case.
- If an abstraction hides more than it clarifies, do not add it.
- If the result would look like a tutorial clone, the task is not done: the product has its own
  design and its own components.

## Working Principles

- Prefer small, focused changes.
- A feature lands where it belongs (`ai/rules/architecture/`): a contract both sides use in
  `packages/shared`, routes and logic in the feature's module of `apps/api`, screens in the
  feature's folder of `apps/web`. An app never imports from another app.
- The shared base is written once: a module reuses the layout, auth and utilities that exist, it
  does not bring its own copy.
- Every query on user or workspace data is scoped by the auth context (`ai/rules/security/`).
- Follow the existing folder structure, file naming and patterns.
- Do not add new abstractions unless they remove real duplication or clarify a boundary.
- Do not rewrite working code just to make it look different.
- If a request conflicts with these rules, follow the user's explicit request and mention the
  tradeoff.
