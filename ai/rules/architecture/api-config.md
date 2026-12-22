# Architecture: the API configuration

How the API reads its environment; the layers of the API are in `api.md`.

- Env variables are validated at startup by `validateEnv` (`ConfigModule` of `common/config`); an
  invalid env stops the start with a message that names every offending variable, never its value.
- The env is one flat zod schema in `common/config/config.schema.ts` that checks the real variable
  names, so an error names what to set in `.env`; `validateEnv` parses it and `toAppEnv` builds the
  camelCase object by domain (`app`, `database`) from named functions (`toAppConfig`,
  `toAuthConfig`, ...) of `config.utils.ts`. A new variable is a key in the schema and a line in one
  of them. Code reads it only through `getEnv(configService, 'database.url')`, never through
  `process.env`; the one exception is `apps/api/prisma.config.ts`, which the Prisma CLI loads
  outside the app. A flag derived from env (`app.isProduction`) is computed in `toAppEnv`, never by
  comparing `nodeEnv` in the code that uses it.
- No env variable has a default in code (`.default(...)`, a `DEFAULT_*` constant, a fallback per
  environment): each is required, listed in `.env.sample`, and a missing or empty one stops the
  start. An empty value is valid only where it means "off" (`ADMIN_EMAILS`: no admin).
- Each variable's rule is written inline in the one `envSchema`; only the building of the object is
  split into named functions, and the input type (`RawEnv`) is inferred from the schema. The
  constants only the schema uses live in `common/config/config.constants.ts`.
- `.env.sample` lists every key with a description as its value; `.env*` stays out of git.
