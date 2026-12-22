# MCP tools of workspaces

**Behavior change (new tools).** An AI client with a personal token can list the workspaces of its
owner, read, create and change one, and read its audit log. Endpoint, token and error rules:
the MCP endpoint spec (`2026-12-21-my-544-api-mcp-endpoint.md`).

## Tools

The result is the JSON of the REST answer as one text item. The user is the owner of the token. A
workspace is named by its current `slug`.

| Tool                  | Scope              | Input                                | Result                |
| --------------------- | ------------------ | ------------------------------------ | --------------------- |
| `list-my-workspaces`  | `workspaces:read`  | none                                 | `WorkspacesResponse`  |
| `get-workspace`       | `workspaces:read`  | `slug`                               | `WorkspaceResponse`   |
| `create-workspace`    | `workspaces:write` | `name`, optional `slug`              | `WorkspaceResponse`   |
| `update-workspace`    | `workspaces:write` | `slug`, `changes`: `name` and `slug` | `WorkspaceResponse`   |
| `get-workspace-audit` | `workspaces:read`  | `slug` and the filters below         | `AuditEventsResponse` |

- The three reading tools carry `readOnlyHint`.
- `get-workspace` writes nothing: unlike `GET /workspaces/:slug`, it does not remember the
  workspace as the last one the web app opens.
- `create-workspace` behaves like `POST /workspaces`: the token owner becomes the owner, a missing
  `slug` is made from the name.
- `update-workspace` takes in `changes` the body of `PATCH /workspaces/:slug`: at least one of
  `name` and `slug`, where `changes.slug` is the new slug.
- The filters of `get-workspace-audit` are the query of `GET /workspaces/:slug/audit` without
  `actorId` (a tool takes no uuid; `searchTerm` finds a person by name or email): `page`,
  `pageSize`, `searchTerm`, `type` (comma-separated), `from`, `to`.

## Access and errors

As on the REST routes. Each failure is a tool error (`isError`) with the message of the service.

| Case                                         | Answer                          |
| -------------------------------------------- | ------------------------------- |
| a slug of no workspace of the token owner    | `Workspace not found`           |
| `update-workspace` by a member or a guest    | `Your role does not allow this` |
| `get-workspace-audit` by a member or a guest | `Workspace not found`           |
| a taken `slug`                               | `Slug is already taken`         |
| input that fails its schema                  | the validation message          |
| a token without the scope of the tool        | HTTP `403` `insufficient_scope` |

No tool deletes a workspace or hands over its ownership.
