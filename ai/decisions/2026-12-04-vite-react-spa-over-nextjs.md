# A Vite + React SPA, no server rendering

Date: 2026-12-04 · Status: accepted

## Context

The whole product sits behind a login and is real-time almost everywhere: board, documents, chat,
presence. There is no public content to index. The frontend could be a single-page app or a
server-rendering framework.

## Decision

- `apps/web` is a single-page app: Vite, React 19 and the React Compiler.
- Everything renders in the browser, and the browser talks to the API directly; in development the
  Vite server proxies `/api`, so the page always calls its own origin.
- No server rendering, no server components, no server-side data layer in the web app.

## Consequences

- Auth lives in one place, the API; the web app holds only the access token in memory.
- Server data on the client goes through one cache (decision `tanstack-query-for-server-state`), which
  real-time events can patch.
- The React Compiler memoizes, so components carry no manual `useMemo`, `useCallback` or `memo`
  (`ai/rules/react.md`).
- Rejected: Next.js App Router. It is present in most vacancies, but here it becomes a proxy layer in
  front of the API, auth lives in two places, and the live modules still need a client cache.
