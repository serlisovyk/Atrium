# The API is an MCP server on `@nestjs/mcp`

Date: 2026-12-21 · Status: accepted

## Context

Users want to work with Atrium from an AI client (Claude Desktop, Claude Code, Cursor): create
tasks, read a board, change settings. The design spec lists «AI features inside the product» as a
non-goal and names this one exception, to be decided in a record.

## Decision

- Atrium embeds no AI. It is an integration point: `POST /api/v1/mcp`, Streamable HTTP without
  sessions, served by `@nestjs/mcp` (`identity/mcp`). The client authenticates with a personal token
  (decision `personal-access-tokens`) in `Authorization: Bearer`; there is no own OAuth server.
- The library's `auth` gate checks the token (`findActive` of the tokens module), answers `401` with
  a challenge and `403` for a tool whose `scopes` the token lacks. The route is `@Public()` so the
  JWT `AuthGuard` leaves it to the gate; REST still refuses `atr_…`.
- A tool is a method of a provider `<module>.mcp.ts` beside the controller, calls the same service
  and reads the user from the token (`getMcpUserId`), never from an argument. Tools are fewer than
  endpoints and made for a model: they take slugs and keys, not uuids. A module that adds or changes
  endpoints changes its tools in the same task (`ai/rules/definition-of-done.md`).
- Never through MCP: sign-in, registration, refresh, password change and reset, `logout-all`,
  sessions, token management, the server admin, deleting a workspace, handing over its ownership,
  deleting a project, accepting an invite. What a user does by hand otherwise has a tool.
- `@nestjs/mcp` declares NestJS 12 as a peer; the API stays on 11 (decision
  `nest-decorator-metadata`) and the package runs on it (ESM, loaded by `require` on Node 24).
  `peerDependencyRules` in `pnpm-workspace.yaml` accepts 11 for it; the move to NestJS 12 is a
  record of its own.

## Consequences

- The `scopes` of a tool work only with the gate, so the gate's OAuth shape shows: the metadata
  route `/.well-known/oauth-protected-resource/api/v1/mcp` names `WEB_URL` as the authorization
  server, which does not exist. A client with a valid token never reads it.
- The gate needs an `expiresAt` in the verified token: it is the time of the check plus an hour; the
  real expiry is checked in `findActive` on every request.
- Rejected: an own guard with the scopes checked by hand (a missing scope would be a tool error, not
  `403`, and every tool of every module would repeat the check); tools as decorators on REST
  endpoints (one per endpoint, uuids in the input, no room to shape them for a model); another MCP
  package (the NestJS docs use this one).
