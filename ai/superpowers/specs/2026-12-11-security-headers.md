# Security Headers

Spec for MY-561: the API answers every request with security headers and without `X-Powered-By`. The
CSP of `apps/web` is a deployment task, not this one.

## Every answer

Every response of the API, whatever its status (a `200`, the error envelope, a `404`, a `429`), carries:

- `X-Content-Type-Options: nosniff`: a browser does not guess the type of a body.
- `X-Frame-Options: SAMEORIGIN`: an answer cannot be put into a foreign frame.
- `Referrer-Policy: no-referrer`, `Cross-Origin-Resource-Policy: same-origin`,
  `Cross-Origin-Opener-Policy: same-origin`: the other `helmet` defaults, kept as they are.

`X-Powered-By` is never sent. The headers are set before every other middleware, so an answer of the
cookie parser, the body limit or the filter has them too.

## Transport security

- `Strict-Transport-Security` is sent only when `NODE_ENV=production`; in development and in tests it
  is absent, so a browser does not pin `localhost` to HTTPS.
- Production sits behind HTTPS (deployment); the header is meaningless on plain HTTP.

## Swagger UI

`GET /docs` still answers `200` with the page and the page works in a browser: no violation of the
content security policy in the console, and `GET /openapi.json` is unchanged. The policy the API
sends is the open question of the plan.

## Not changed

No route, body, status code or error code changes. The real-time gateway is not an Express route and
is not affected. A web app on another origin is not supported: the API sets
`Cross-Origin-Resource-Policy: same-origin`, so it would need that header changed together with CORS
(`ai/rules/security/auth-and-input.md`).
