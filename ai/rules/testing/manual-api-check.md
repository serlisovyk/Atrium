# Testing: manual API check

A change to an endpoint, a schema, a service or an error is also called by hand against a running
server, the error cases included: a green test run does not prove an endpoint works. It applies once
`apps/api` exists (`ai/map/api/`).

Every task runs its own server on its own port and its own throwaway Postgres, Redis and storage
containers, with their own names and host ports; never the author's server, database, `.env` or
compose stack:

```bash
docker run -d --rm --name atrium-pg-my-<n> -e POSTGRES_USER=atrium -e POSTGRES_PASSWORD=atrium -e POSTGRES_DB=atrium -p <db-port>:5432 postgres:16-alpine
docker run -d --rm --name atrium-redis-my-<n> -p <redis-port>:6379 redis:7-alpine
docker run -d --rm --name atrium-storage-my-<n> -e AWS_ACCESS_KEY_ID=atrium -e AWS_SECRET_ACCESS_KEY=atrium-secret -e S3_BUCKET=atrium -p <storage-port>:8333 chrislusf/seaweedfs:4.59
NODE_ENV=development LOG_LEVEL=debug TRUST_PROXY=0 WEB_URL=http://localhost:5173 JWT_ACCESS_SECRET=<32+ characters> ADMIN_EMAILS= GITHUB_CLIENT_ID= GITHUB_CLIENT_SECRET= GOOGLE_CLIENT_ID= GOOGLE_CLIENT_SECRET= PORT=<port> DATABASE_URL=postgresql://atrium:atrium@localhost:<db-port>/atrium REDIS_URL=redis://localhost:<redis-port> S3_ENDPOINT=http://localhost:<storage-port> S3_REGION=us-east-1 S3_BUCKET=atrium S3_ACCESS_KEY_ID=atrium S3_SECRET_ACCESS_KEY=atrium-secret S3_FORCE_PATH_STYLE=true pnpm --filter @atrium/api dev
docker stop atrium-pg-my-<n> atrium-redis-my-<n> atrium-storage-my-<n>
```

Call the endpoints with curl, the happy path and the error cases, then stop the server and the
containers.

The integration suite runs on the same containers, with the variables of the "Integration tests" job
of `.github/workflows/ci.yml`, not those of the dev server: a test that reads `TEST_ENV` instead of
the app's config passes with the agent's variables and fails in CI. Only the values, not the CI
runner: the time and the cache stay the same.

```bash
NODE_ENV=test LOG_LEVEL=error PORT=3000 TRUST_PROXY=0 WEB_URL=http://localhost:5173 JWT_ACCESS_SECRET=ci-access-secret-of-at-least-32-characters ADMIN_EMAILS='' GITHUB_CLIENT_ID='' GITHUB_CLIENT_SECRET='' GOOGLE_CLIENT_ID='' GOOGLE_CLIENT_SECRET='' DATABASE_URL=postgresql://atrium:atrium@localhost:<db-port>/atrium REDIS_URL=redis://localhost:<redis-port> S3_ENDPOINT=http://localhost:<storage-port> S3_REGION=us-east-1 S3_BUCKET=atrium S3_ACCESS_KEY_ID=atrium S3_SECRET_ACCESS_KEY=atrium-secret S3_FORCE_PATH_STYLE=true pnpm --filter @atrium/api test:integration:affected
```
