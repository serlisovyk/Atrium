# Auth Rate Limits

Spec for MY-408: limits on registration, login and refresh per client address, and the `429` answer.
The wider behavior is in `2026-12-04-account-and-workspaces-design.md` ("Accounts and sessions"); why
the limits are built this way is the decision `auth-rate-limits`. Joining by invite and resetting a
password get their limits with their own endpoints.

## Limits

Each route counts the requests of one client address on its own: a client that used up its logins can
still register.

| Route                        | Limit | Window     |
| ---------------------------- | ----- | ---------- |
| `POST /api/v1/auth/login`    | 5     | 15 minutes |
| `POST /api/v1/auth/register` | 3     | 1 hour     |
| `POST /api/v1/auth/refresh`  | 20    | 1 minute   |

- The window slides: every request is remembered for the window length and then forgotten. The
  request over the limit is refused while the limit's worth of requests is still inside the window,
  and the first one that falls out of it makes room for the next.
- Every request to these routes counts, whatever its answer: a wrong password, a taken email, a
  malformed body, an invalid cookie. A refused request is not counted again, so a client that keeps
  trying does not extend its own wait.
- The limit is checked before the body is validated and before any password is hashed, so a refused
  request costs the server almost nothing.
- Every other route is unlimited: `GET /api/v1`, `GET /api/v1/health`, `POST /api/v1/auth/logout`
  and `GET /api/v1/auth/me`.

## The client address

The address is the one the connection comes from (`request.ip`). The API trusts no proxy header, so
`X-Forwarded-For` is ignored. Behind a reverse proxy every client would share the proxy's address:
enabling `trust proxy` is part of putting a proxy in front, not of this change.

## The answer over the limit

`429` in the error envelope with its own code and a fixed English message:

```json
{
  "error": {
    "code": "TOO_MANY_REQUESTS",
    "message": "Too many requests, try again later"
  }
}
```

The `Retry-After` header holds the whole seconds until the client may try again. Requests that pass
carry the `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset` headers of the library.

A refused refresh does not clear the cookie: the session is not invalid, the client is early.

## Storage

The counters live in the memory of the API process: a restart resets them, and several instances
would not share them. A shared store arrives with Redis (`2026-12-04-atrium-design.md`).

## OpenAPI

Register, login and refresh document a `429` with the error envelope.

## Not in this change

Per-account lockout, a CAPTCHA, a limit on the other routes, a shared store, `trust proxy`, the
interface text for `TOO_MANY_REQUESTS` (the web app translates errors by code, MY-410 and MY-411).
