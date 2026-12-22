# Request logs and the request id

Spec for MY-560: what the API writes to its log for a request, and the `X-Request-Id` header. No
route, body or status code changes.

## The request id

- Every answer of the API carries `X-Request-Id`, errors, `404`, `/docs` and `/health` included.
- A request that sends `X-Request-Id` with a UUID gets the same value back. A missing, empty,
  repeated or not-a-UUID header is replaced by a freshly generated UUID: only a UUID ever reaches
  the log.
- The id is kept next to the tab id for the whole request and is the `requestId` of every log line
  written during it, the line of `AllExceptionsFilter` included.

## The request line

One line per request, written when the answer is finished, with: `req.method`, `req.path` (no query
string), `res.statusCode`, `responseTime` in ms, `requestId`, `userId` (when the request was
authorized), `workspaceId` (when the request went through a workspace route).

- Level: `info` for `1xx`-`3xx`, `warn` for `4xx`, `error` for `5xx`. A successful
  `GET /api/v1/health` is `debug` (a probe is noise); a failed one keeps its level.
- The token of `/api/v1/invites/<token>` and `/api/v1/password-reset/<token>` is written as
  `[redacted]`.
- Never in a line: a request or response body, `Authorization`, `Cookie`, `Set-Cookie`, `password`,
  `currentPassword`, `newPassword`.
- A `500` also has the line of the filter with the error and its stack, carrying the same
  `requestId` as the client got.

## Format and level

- `development`: one readable line per entry. `production`: one JSON object per line. `test`: only
  errors.
- `LOG_LEVEL` (`fatal`, `error`, `warn`, `info`, `debug`, `trace`, `silent`) sets the level; unset,
  it is `debug` in `development`, `info` in `production`, `error` in `test`. Another value stops the
  start and is named.
- The logger is set before the first Nest log, so the start of Nest is written in the same format.

## Socket.IO and scripts

- A socket connecting and disconnecting is one `debug` line each, with `userId`. Events are not
  logged.
- `admin:reset-link` prints only errors, as before.

## Not in this change

Metrics, tracing, shipping logs elsewhere; logs of business actions (the audit log and the task
history record those); rewriting the existing `Logger` calls.
