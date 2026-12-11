# Security Headers Implementation Plan

**Goal:** MY-561: `helmet` in `setupApp` so every answer carries the security headers and none carries
`X-Powered-By`, with `Strict-Transport-Security` in production only, and Swagger UI at `/docs` unbroken.

**Spec:** `ai/superpowers/specs/2026-12-11-security-headers.md`. Decisions read: `rest-and-openapi`,
`api-layout-after-swoosh`, `api-tests-outside-src`.

## Author's decisions (2026-12-11, final)

- Option 2 below: helmet's default CSP everywhere, `/docs` included. Only if Swagger UI shows CSP
  violations in the browser console, a relaxed policy for `/docs` alone (option 3); which one it ended up
  being, and the console output, are recorded under "Outcome".

## The CSP for `/docs`

`helmet` sends a `Content-Security-Policy` by default (`default-src 'self'`, `script-src 'self'`,
`style-src 'self' https: 'unsafe-inline'`, `img-src 'self' data:`, `upgrade-insecure-requests`, ...).
Swagger UI loads its scripts and styles from the same origin, but may need more than the default, and
the page has inline pieces. The API answers JSON, so a CSP matters little for it; it matters for the web
app, which is out of scope. The options:

1. **CSP off for the whole API** (`contentSecurityPolicy: false`). One line, nothing can break `/docs`.
   Loses a policy that protects almost nothing here (JSON is not rendered), but also leaves `/docs`
   itself, an HTML page, without one.
2. **Helmet's default CSP everywhere, `/docs` included, as is.** Zero extra code if the page works
   under it; this is verified in the browser first. If it does not, fall back to option 3.
3. **Default CSP for the API, a relaxed one for `/docs` only** (a second `helmet` instance on the
   docs path with `'unsafe-inline'` for scripts and styles). Strictest, but a second policy to keep in
   step with `@nestjs/swagger` and its UI bundle.

**Recommendation: option 2 with option 3 as the fallback**, decided by the browser check at the
implementation: the default CSP stays on for everything, and `/docs` gets a looser policy only if the
console shows violations under the default one. Option 1 is the cheapest, but turning a protection off
to avoid a check is the worse default.

## Other choices

- `helmet` goes in `apps/api` only (`dependencies`, caret range like `cookie-parser`); the catalog is
  for versions shared by several packages.
- A function of its own in `shared/setup` (`setupSecurityHeaders`), called first in `setupApp`, so the
  headers precede `cookieParser`, the request context and the Swagger routes; it takes `isProduction`
  and passes `strictTransportSecurity: false` outside production. `setupApp` reads the config first,
  as it already returns it.
- `X-Powered-By` is removed by `helmet` itself; no `app.disable` call.
- No env variable, no change to `packages/shared`, no migration.

## Tasks

Commits on `my-561-security-headers`; the `feat:` test first, committed with its code.

1. **Docs.** This plan and the spec (`docs:`).
2. **`helmet`** in `apps/api` (`build:`).
3. **The headers.** `setupSecurityHeaders` in `shared/setup`, called first in `setupApp`; the CSP as
   the author decides (`feat:`). Tests (e2e, `system.e2e.spec.ts`): an answer carries `nosniff` and
   `X-Frame-Options` and not `X-Powered-By`; the same on a `404` and a `400`; no
   `Strict-Transport-Security` in the test environment and one with `isProduction` (the app made with
   `config: { 'app.isProduction': true }`); `GET /docs` is `200`.
4. **Docs.** A line in `ai/rules/security/auth-and-input.md` ("Input and origin": the API sets the
   headers through `helmet`; `Strict-Transport-Security` in production only), `ai/map/api.md` if a
   line fits its limit, `README.md` only if it lists such facts.

## Outcome

Option 2 held: Swagger UI at `/docs` under helmet's default CSP rendered all 65 operations in the built-in
browser, and the console, read after two loads, had no CSP violations and no messages at all. No relaxed
policy for `/docs` was added; the test pins that `/docs` itself carries the default CSP.

## Verification

The checks of `AGENTS.md`; a curl run on throwaway containers (`atrium-pg-my-561` on 15561,
`atrium-redis-my-561` on 16561, API on 3561): `curl -i /api/v1/health`, a `404`, a `400`, `/docs` and
`/openapi.json`, once with `NODE_ENV=production` to see `Strict-Transport-Security`; Swagger UI in the
built-in browser with the console open.
