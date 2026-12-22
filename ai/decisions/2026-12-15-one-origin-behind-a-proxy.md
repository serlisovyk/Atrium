# One origin in production, behind a reverse proxy

Date: 2026-12-15 · Status: accepted

## Context

In development the Vite server proxies `/api` (Socket.IO included) to the API, so the browser sees
one origin and the API never needs CORS. Production could split the web app and the API across two
domains, which would need CORS, credentialed requests for the refresh cookie and an origin for the
Socket.IO gateway.

## Decision

- A reverse proxy serves the web app and the API from **one domain**: `/` is the built web app,
  `/api` (REST, `/docs` and the Socket.IO path `/api/socket.io`) goes to the API. The browser sees
  the same origin as in development.
- The API never calls `enableCors` and sends no `Access-Control-*` header; `ai/rules/security/`
  states the rule, the README shows the routes. `TRUST_PROXY` (decision
  `rate-limits-in-redis-fail-open`) tells the API how many proxies stand in front of it.
- The refresh cookie was checked against this scheme and fits it unchanged: `HttpOnly`,
  `SameSite=Strict`, `Secure` in production (the proxy terminates TLS), path `/api/v1/auth` (the
  proxy keeps the `/api` prefix) and no `Domain`, so it is bound to the one host and the browser
  sends it on the same-site refresh call (decision `auth-tokens`).

## Consequences

- No CORS code, no preflight, no origin list to keep in step with `WEB_URL`; the helmet
  `Cross-Origin-Resource-Policy` stays `same-origin`. A test guards that a foreign `Origin` gets no
  `Access-Control-Allow-Origin`.
- Production needs a proxy that routes by path and forwards WebSocket upgrades on `/api`; the API
  alone does not serve the web app.
- Rejected: separate origins with `enableCors` strictly on `WEB_URL` (a second config to keep right,
  a preflight on every call, a cross-origin cookie), `credentials: true` with `SameSite=None` on the
  refresh cookie (it would drop the strict CSRF defence of `auth-tokens`), and an origin option on
  the Socket.IO gateway (the same list again).
- If two origins are ever needed, a new record comes first. It would set `enableCors` with `origin`
  strictly equal to the origin from env (never `*`, never the request's origin) and
  `credentials: true`, the same origin on the gateway, `Cross-Origin-Resource-Policy: cross-origin`,
  and a cookie of `SameSite=None; Secure` or a shared parent `Domain` with `SameSite=Lax` (on a
  cross-site setup `Strict` would not be sent).
