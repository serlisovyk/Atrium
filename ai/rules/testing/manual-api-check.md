# Testing: manual API check

A change to an endpoint, a schema, a service or an error is also called by hand against a running
server, the error cases included: a green test run does not prove an endpoint works. It applies once
`apps/api` exists (`ai/map/api/`).

Every task runs its own server on its own port and its own throwaway Postgres and Redis containers,
with their own names and host ports; never the author's server, database, `.env` or compose stack:

```bash
docker run -d --rm --name atrium-pg-my-<n> -e POSTGRES_USER=atrium -e POSTGRES_PASSWORD=atrium -e POSTGRES_DB=atrium -p <db-port>:5432 postgres:16-alpine
docker run -d --rm --name atrium-redis-my-<n> -p <redis-port>:6379 redis:7-alpine
NODE_ENV=development LOG_LEVEL=debug TRUST_PROXY=0 WEB_URL=http://localhost:5173 JWT_ACCESS_SECRET=<32+ characters> ADMIN_EMAILS= PORT=<port> DATABASE_URL=postgresql://atrium:atrium@localhost:<db-port>/atrium REDIS_URL=redis://localhost:<redis-port> pnpm --filter @atrium/api dev
docker stop atrium-pg-my-<n> atrium-redis-my-<n>
```

Call the endpoints with curl, the happy path and the error cases, then stop the server and the
containers.
