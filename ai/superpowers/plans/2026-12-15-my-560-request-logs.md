# Request logs and the request id

**Goal:** MY-560. The log says who called what, when, how long it took and which request an error
belongs to. Behavior: `specs/2026-12-15-my-560-request-logs.md`. First task of the stage: the next
tasks and the queues write to this logger.

**Decisions:** a new record, `2026-12-15-pino-logger.md`. Nothing in `ai/decisions/` is reversed.

## Author's answers (issue, 2026-12-15)

1. The logger is `nestjs-pino`.
2. `development`: a readable one-line output through `pino-pretty` (a dev dependency); `production`:
   JSON; tests: silent or `error`. `LOG_LEVEL` in `common/config` with a default by `NODE_ENV`,
   described in `.env.sample`.
3. The rule on what may and may not be logged goes into `ai/rules/security/` (the "Logs" part of
   `auth-and-input.md`).
4. Logs stay technical and general: the request line from the middleware plus the existing `Logger`
   calls (errors, Redis, realtime). No action logs inside services ("project created"): business
   actions are the workspace audit log and the task history. The rule and the decision record say
   so.

## Choices made in this plan

- **Packages:** `nestjs-pino`, `pino`, `pino-http` (its peers) and `pino-pretty` (dev). Added only
  by this task.
- **Folder `common/logger/`:** `LoggerModule` (wraps `nestjs-pino`'s module through `forRootAsync`
  over `ConfigService`), the params factory, the redaction paths, `toLoggedPath`. A `LOG_STREAM`
  token holds the destination so a test can read the lines; without one, development uses the
  `pino-pretty` transport and production writes JSON to stdout.
- **Wiring:** `NestFactory.create(AppModule, { bufferLogs: true })` and
  `app.useLogger(app.get(Logger))`, so every existing `new Logger(...)` writes through pino and
  Nest's own start is in the new format. The calls are not rewritten.
- **Request id:** `requestContextMiddleware` (it runs first) takes `X-Request-Id` if it is a UUID,
  else generates one, sets the response header and stores it in the `AsyncLocalStorage` beside
  `tabId` (`getRequestId`). pino's `genReqId` reads it, so the line, the in-request logs
  (`quietReqLogger`, the id is bound as `requestId`) and the header agree.
- **The line:** serializers shrink `req` to `{ method, path }` and `res` to `{ statusCode }`;
  `customProps` reads `req.user.id` and `req.workspace.workspace.id` when the answer is finished,
  after the guards have set them; `customLogLevel` maps 5xx, 4xx and the health probe;
  `customErrorObject` drops pino-http's invented error.
- **Redaction:** `redact` paths for the three headers and the three password fields (defence in
  depth: bodies and headers are not serialized at all), a unit test of the paths through a real
  pino. Invite and reset tokens are cut out of the path by `toLoggedPath`, which is unit-tested.
- **`AllExceptionsFilter`:** logs `error(exception)`: with `nestjs-pino` a second string argument
  would become the context or the message and repeat the stack that the `err` serializer already
  writes. Its test follows.
- **Buffering:** `bufferLogs: true` goes in through an instance of `NestApplicationContextOptions`
  (the deep import of the class), because the lint rule `no-unsafe-class-instance-assignment`
  refuses a plain object there.
- **Tests:** `createTestApp` and the integration helper give `LOG_STREAM` a discarding stream;
  `nestjs-pino` keeps one root logger per process, so a spec that reads the lines sets `LOG_LEVEL`
  before the imports (`vi.hoisted`).
- **Env:** `LOG_LEVEL` enum optional, default by `NODE_ENV` resolved in the schema transform to
  `app.logLevel`.
- **Socket.IO:** two `debug` lines in `RealtimeGateway` (connect, disconnect) with `userId`.

## Commits

1. `docs:` this plan and the spec.
2. `feat:` `LOG_LEVEL` in the env schema (test first on defaults and rejection), `.env.sample`.
3. `feat:` request id in the request context and the header (test first).
4. `feat:` the logger: dependencies, `common/logger`, `bufferLogs`, the request line, redaction, the
   filter (tests first: redaction config, `toLoggedPath`, e2e on the lines).
5. `feat:` the socket connect and disconnect lines (test first).
6. `docs:` README, maps, the log rule, the decision record.

## Verification

The gate of `AGENTS.md`, the integration suite on throwaway Postgres and Redis, and by hand with
curl on port 3720: `X-Request-Id` echoed and replaced, the login line without a password or cookie,
a 4xx and a `500` line with the same id, `NODE_ENV=production` lines parse as JSON, the health probe
absent at `info`, `admin:reset-link` prints only the link.
