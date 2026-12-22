# MCP tools of projects and project guests

**Behavior change (new MCP tools).** An AI client with a personal access token finds the projects of
a workspace and their keys, creates, changes, archives and restores a project, and manages its
guests. The endpoint, the token and the errors are those of the MCP endpoint spec
(`2026-12-21-my-544-api-mcp-endpoint.md`).

## Tools

`slug` is the workspace slug and `key` the project key; no input takes an id. The result is the JSON
of the REST answer as one text item; `remove-project-guest` answers no content, as the REST `204`
does.

| Tool                   | Scope            | Roles        | Input                  | Hint        |
| ---------------------- | ---------------- | ------------ | ---------------------- | ----------- |
| `list-projects`        | `projects:read`  | any member   | `slug`                 | read-only   |
| `get-project`          | `projects:read`  | any member   | `slug`, `key`          | read-only   |
| `create-project`       | `projects:write` | owner, admin | `slug`, `name`, `key`  | additive    |
| `update-project`       | `projects:write` | owner, admin | `slug`, `key`, changes |             |
| `archive-project`      | `projects:write` | owner, admin | `slug`, `key`          | destructive |
| `restore-project`      | `projects:write` | owner, admin | `slug`, `key`          | additive    |
| `list-project-guests`  | `projects:read`  | owner, admin | `slug`, `key`          | read-only   |
| `add-project-guest`    | `projects:write` | owner, admin | `slug`, `key`, `email` | additive    |
| `remove-project-guest` | `projects:write` | owner, admin | `slug`, `key`, `email` | destructive |

- `create-project` also takes `description` and `copyStatusesFrom` (the key of the project whose
  statuses and labels are copied), as `POST .../projects` does.
- `update-project` changes `name`, `description` and `sprintsEnabled`; with none of them it is a
  tool error and nothing is saved.
- A guest sees in `list-projects` and `get-project` only the projects they were added to.
- There is no tool that deletes a project.

`additive` is `destructiveHint: false`: MCP takes a writing tool without the hint for destructive.

## Errors

A tool error (`isError`) carries the message of the service; a token without the scope answers HTTP
`403`.

| Case                                                  | Message                         |
| ----------------------------------------------------- | ------------------------------- |
| a workspace the user is not in                        | `Workspace not found`           |
| an unknown project, or one the guest was not added to | `Project not found`             |
| a role the tool does not allow                        | `Your role does not allow this` |
| a change of an archived project, a taken key, a limit | as REST                         |
| input that fails its schema                           | the validation message          |

## The guest's email

- `email` is trimmed and lowercased, as at registration.
- An email of no account and an email of an account outside the workspace answer the same
  `Member not found`: the tools never say whether an account exists elsewhere.
- A member who is not a guest: `Only a guest of the workspace can be added to a project`.
- `remove-project-guest` of a member who is not in the project: `The guest is not in the project`.
