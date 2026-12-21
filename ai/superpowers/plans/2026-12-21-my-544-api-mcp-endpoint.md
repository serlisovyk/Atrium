# Plan: MCP endpoint and the account tools

Spec: `../specs/2026-12-21-my-544-api-mcp-endpoint.md`. Decisions in force:
`personal-access-tokens`, `nest-decorator-metadata` (NestJS stays on 11),
`one-origin-behind-a-proxy`; the playbook `ai/skills/api-endpoint.md`.

## Prototype (throwaway, not committed)

`@nestjs/mcp` 1.0.0 with a test module on the repo's NestJS 11.2.12 and `connectMcpClient`:

- **Installs and runs, with a peer warning.** The package declares `@nestjs/common`/`core` `^12`
  and needs `@modelcontextprotocol/server` and `client` `^2.4` (2.6.0 installed; `zod` 4.6.7 is
  above its 4.2 minimum). The tests pass on 11. The package is ESM-only; the API is CommonJS and
  loads it with `require`, as it loads `@atrium/shared` (`require('@nestjs/mcp')` works on Node 24).
  So it is usable: the author's stop condition (unusable library) does not hold. The warning is
  silenced in `pnpm-workspace.yaml` (`peerDependencyRules`) and written into the decision record;
  moving to NestJS 12 is the open question the record names.
- **Question 1, OAuth.** With the module's `auth` option the library is an OAuth resource server:
  it checks the bearer, answers `401` with `WWW-Authenticate` and `resource_metadata`, and serves
  `/.well-known/oauth-protected-resource/<path>`; a token without a tool's `scopes` gets `403`
  (`InsufficientScopeError`); a token the verifier returns `null` for gets `401`. The `scopes` of a
  tool work **only** with this gate. A client that holds a static header never needs the
  metadata (it is read after a `401`); a client with a wrong token may try OAuth discovery, find no
  authorization server and fail with a `401`: the same end as without the metadata.
  **Choice:** the library's `auth` gate with our verifier, not an own guard with scopes by hand.
  Reason: the `403` on a missing scope, the `401` challenge and the per-tool `scopes` come ready
  and are what the spec asks; an own guard would return the scope error as a tool result
  (`isError`), not as `403`, and would need a second check in every tool of every module.
  Costs: the library wants `expiresAt` in the `AuthInfo` (we pass the time of this verification
  plus an hour; the real expiry is checked in `findActive`) and an `authorizationServers` value
  (the origin of `WEB_URL`). If the real Claude Code turns out to stumble on the metadata, the
  fallback is to drop `auth` and check the token in a guard; the author checks it after the merge.
- **Question 2, the JWT `AuthGuard`.** The MCP route is an HTTP controller, so the global guard
  runs on it and would answer `401` to `atr_…` as a JWT. **Choice:** `@Public()` on the controller
  through the module's `decorators` option, so the guard lets it through and the library's gate is
  the only check. Reason: nothing else in `AuthGuard` changes, REST keeps rejecting `atr_…`, and
  `Public` is the existing marker for "this route checks its own credential".

## Where the code lives

- `modules/identity/mcp/`: `McpModule` holds `NestMcpModule.forRootAsync` with `imports`
  (`AccessTokensModule`), `decorators` (`@Public()`, `ApiExcludeController`) and `getMcpConfig` of
  `mcp.config.ts` as the factory. The wiring knows a feature (tokens, `Public`), so it lives in
  `modules/`, not `common/`; `IdentityModule` imports it and `AppModule` only lists modules. The
  config builds the `AuthInfo` (`clientId` the token id, `scopes`, `extra.userId`, the resource from
  `WEB_URL`) from `AccessTokensService.findActive`; `getMcpUserId(ctx)` reads the user back.
- `modules/identity/account/account.mcp.ts`: `AccountMcp`, a provider of the `AccountModule` that
  calls `AccountService`, as the controller does; its `Tool` decorators are in `account.tools.ts`.

## Steps (commits)

1. `docs:` this plan and the spec.
2. `build:` `@nestjs/mcp`, `@modelcontextprotocol/server` and (dev) `client` in the `catalog`,
   `peerDependencyRules`, `package.json`, lockfile.
3. `feat:` the endpoint with its test first: no token, a JWT, an unknown, revoked, expired, banned
   user's token → `401` over real HTTP; the metadata route; the endpoint not in OpenAPI; a live
   token connects (`connectMcpClient`).
4. `feat:` the account tools with their test first: list, both calls, `update-my-settings`
   validation, `403` without `account:write`, `getMcpUserId`, the revoked token on a call.
5. `docs:` the decision record `mcp-endpoint-with-personal-tokens` (also: no conflict with the
   non-goal «AI features»: Atrium embeds no AI, it offers an integration point), the rule of
   step 7 in `ai/rules/definition-of-done.md`, a line in `ai/task-template.md`, `apps/api/README.md`
   (connecting Claude Desktop and Code), the maps, `ai/skills/api-endpoint.md` (a tool of the
   module).

## Verification

`pnpm verify`; by hand with a script of `@modelcontextprotocol/client` on my own server and
database (`PORT=3544`, Postgres 15544, Redis 16544): the tools list, both tools, no token, revoked,
expired, a token without `account:write`, curl of `/api/v1/mcp` without a token;
`pnpm --filter @atrium/api test:integration:affected` on that database.
