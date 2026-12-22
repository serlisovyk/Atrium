# One structured logger, `nestjs-pino`, for technical logs only

Date: 2026-12-15 · Status: accepted

## Context

The API wrote only errors, as text, through Nest's `Logger`: nothing said who called what, how long
it took or which request an error belonged to, and plain text cannot be searched in production.
Later tasks (queues, scheduled jobs) write to the same log.

## Decision

- `nestjs-pino` (pino, `pino-http`) is the logger of the whole app. `NestFactory.create` buffers the
  logs and `app.useLogger` hands them to it, so every existing `new Logger(...)` writes through pino
  without being rewritten.
- JSON in `production`, one readable line through `pino-pretty` (a dev dependency) in `development`,
  only errors in `test`. `LOG_LEVEL` overrides the level; the default follows `NODE_ENV`.
- One line per request from the middleware, plus the existing `Logger` calls (errors, Redis,
  realtime). The request id is the `X-Request-Id` of the client if it is a UUID, else a new one, and
  every line of the request carries it.
- Logs stay technical and general. There are no action logs inside services ("project created",
  "task moved"): business actions are recorded by the workspace audit log and the task history, and
  a second copy in the log would disagree with them.
- What may be logged is the rule in `ai/rules/security/auth-and-input.md`.

## Consequences

- Rejected: a hand-made interceptor over Nest's `Logger` (no structure, no redaction, no per-request
  context); `winston` (no ready per-request middleware and no redaction for Nest).
- `nestjs-pino` keeps one root logger per process, so a test that needs its own destination provides
  `LOG_STREAM` before the first app of the file is made.
- Metrics, tracing and shipping logs elsewhere are not part of this: they come with the deployment.
