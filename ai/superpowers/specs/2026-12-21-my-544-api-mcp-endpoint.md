# MCP endpoint and the account tools

**Behavior change (a new endpoint).** The API is an MCP server: an AI client (Claude Desktop, Claude
Code, Cursor) connects with a personal access token (`atr_…`, MY-542) and calls tools. This task
adds the endpoint, the token check with scopes and the first two tools, the account's.

## Endpoint

`POST /api/v1/mcp`: Streamable HTTP, stateless (no sessions). The client sends
`Authorization: Bearer atr_…`. The endpoint is not in OpenAPI and needs no JWT.

| Request                                                    | Answer                                      |
| ---------------------------------------------------------- | ------------------------------------------- |
| no `Authorization`, an unknown, revoked or expired token   | `401`, `WWW-Authenticate: Bearer …`         |
| a token of a banned user, a JWT of a login session         | `401`                                       |
| a live token, a call of a tool whose scope the token lacks | `403` `insufficient_scope`                  |
| a live token                                               | the MCP answer; `lastUsedAt` moves (MY-542) |

- `GET /.well-known/oauth-protected-resource/api/v1/mcp` answers the RFC 9728 metadata of the
  endpoint (`resource` is `WEB_URL` + `/api/v1/mcp`). There is no authorization server: the field
  `authorization_servers` names the origin only because the library requires one.
- A token works here only: REST still answers `401` to `Bearer atr_…` (decision
  `personal-access-tokens`).

## Tools

Names are kebab-case; the input is the shared zod schema; the result is the JSON of the REST answer
as one text item. The user of every call is the owner of the token, never an argument.

| Tool                 | Scope           | Input                                                  | Result            |
| -------------------- | --------------- | ------------------------------------------------------ | ----------------- |
| `get-my-account`     | `account:read`  | none                                                   | `AccountResponse` |
| `update-my-settings` | `account:write` | `updateAccountRequestSchema`: name, language, theme, … | `AccountResponse` |

- `update-my-settings` with no field, or an invalid value, is a tool error (`isError`) with the
  validation message; nothing is saved. A change is the same one as `PATCH /account` (the same
  service), so it is saved the same way.
- A failure of a service (`HttpException`) reaches the model as a tool error with its message; a
  record of another user stays "not found".
- `tools/list` shows both tools to every valid token, whatever its scopes; the scope is checked when
  the tool is called.

## Never through MCP

Sign-in, registration, refresh, changing or resetting a password, `logout-all`, sessions, managing
tokens, the server admin, deleting a workspace, handing over its ownership, deleting a project,
accepting an invite. No tool exists for them; a module that adds tools keeps to this list.

## Not in this task

The tools of workspaces, members, projects, statuses and tasks (MY-545 to MY-549); an OAuth
authorization server; connecting the real Claude Code (the author, after the merge).
