# Rate limits in Redis and behind a proxy

Spec for MY-562. No route, request or response shape changes; what changes is where the counters
live and how the address of the client is found.

## Counters

- Every limit counter (the per-address limit of a route and the per-email failure limit of the
  login) lives in Redis with a TTL. A restart of the API, or a second instance, sees the same
  counters.
- The window is fixed: it starts at the first request (the first failed login for the email limit)
  and the counter disappears when it ends. The limits do not change: login 5 per 15 minutes,
  registration 3 per hour, refresh 20 per minute per address, 10 failed logins per hour per email.
- Over a limit the answer is `429` `TOO_MANY_REQUESTS` with `Retry-After`: the whole seconds left of
  the window, at least 1.
- A failed login is counted; a successful login clears the failure counter of the email, and so does
  a password reset.

## Redis is down

- A request is never refused because Redis is unavailable (fail-open): the limits are not applied
  while it is down, the request is answered as usual and every failed counter command writes an
  error line to the log. `/health` still reports Redis, with its own status.
- A request waits for the command timeout of `RedisService` (2 seconds) once per counter command,
  and a login makes three, so it is slower while Redis is down. The limits come back by themselves
  when Redis does.

## The address of the client

- `TRUST_PROXY` is the number of reverse proxies in front of the API; `0` or no variable means none.
  An invalid value (not a whole number, negative) stops the start with a message that names the
  variable.
- With `TRUST_PROXY=1` the address is the one the nearest proxy put into `X-Forwarded-For`; two
  addresses in the header count separately. Without it the header is ignored and the address is the
  one of the connection.
- Turning it on without a real proxy lets any client choose its address by a header and slip the
  per-address limits: `.env.sample` says so.
