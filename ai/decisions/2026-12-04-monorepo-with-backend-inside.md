# A monorepo with the backend inside

Date: 2026-12-04 · Status: accepted

## Context

Atrium needs a web app, a real backend (auth, roles, WebSocket, background jobs) and later a
collaboration server. The backend could live in this repo, in a repo of its own, inside the frontend
framework or at a hosted service.

## Decision

- One repository: `apps/web`, `apps/api`, later `apps/collab`, and shared code in `packages/*`.
- The backend lives in the same repo because web and API share one language and one runtime:
  TypeScript on Node everywhere. Nothing has to be translated across the boundary, so the schemas,
  types and constants of the contract are plain workspace code in `packages/shared`.
- Dependencies point one way, `apps/*` → `packages/*`; an app never imports from another app
  (`ai/rules/architecture.md`).
- Tooling configs live once in the repo root.

## Consequences

- A change that touches the contract, the API and the web app is one branch and one issue.
- One CI run and one set of checks cover both sides; more infrastructure at the start is the price.
- Rejected: a separate repo for the backend (with one language and runtime there is nothing to keep
  apart, and the shared contract would have to be published or copied).
- Rejected: Next.js only, with Server Actions and Route Handlers plus a small WebSocket server (less
  code, but the backend dissolves into the frontend and long-lived sockets are held poorly).
- Rejected: a backend as a service such as Supabase, Liveblocks or Convex (fast, but it removes
  exactly what the project should show).
