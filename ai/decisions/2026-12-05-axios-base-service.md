# axios with a BaseService and interceptors

Date: 2026-12-05 · Status: superseded by 2026-12-05-axios-instance-and-shared-refresh.md

## Context

Every web request needs the `Bearer` header, a refresh and a repeat when the access token has expired
(`auth-tokens`), and a check of the answer against the shared zod schema. Written by hand around
`fetch`, that logic would be a wrapper every service has to remember to use.

## Decision

- `apps/web` calls the API through one axios instance in `shared/api` (`/api/v1`, `withCredentials`,
  the `fetch` adapter). A feature's service extends `BaseService`, whose protected `get`, `post`,
  `patch` and `delete` take the zod schema of the response and return the parsed value; a payload
  that fails its schema throws.
- The `Bearer` header and the refresh on `401` are interceptors of that instance. The refresh runs
  under a Web Lock, is shared by every pending `401` and repeats each request once.
- A component never calls axios; a service is reached through the feature's query hooks
  (`ai/rules/react.md`).

## Consequences

- One place decides what a request carries and what a `401` does; a service cannot forget either.
- The `fetch` adapter keeps the test stub of `fetch` working, so tests need no mocking library.
- A dependency is added next to a platform API; the interceptors and the typed `BaseService` are the
  reason.
- Rejected: a hand-written `fetch` wrapper (the interceptor chain, cancellation and error shape
  would be rebuilt by hand); `ky` (the same job with a second set of conventions and nothing the
  project needs more).
