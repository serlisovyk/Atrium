# MCP tools of statuses

**Behavior change (new MCP tools).** An AI client with a personal access token reads the statuses of
a project (the columns of its board) with their names and categories and sets them up: adds,
renames, recolours, moves and deletes them. The endpoint, the token and the errors are those of the
MCP endpoint spec (`2026-12-21-my-544-api-mcp-endpoint.md`).

## Tools

`slug` is the workspace slug and `key` the project key; no input takes an id. The result is the JSON
of the REST answer as one text item; `delete-status` answers no content, as the REST `204` does.

| Tool             | Scope            | Roles        | Input besides `slug`, `key`              | Hint        |
| ---------------- | ---------------- | ------------ | ---------------------------------------- | ----------- |
| `list-statuses`  | `projects:read`  | any member   |                                          | read-only   |
| `create-status`  | `projects:write` | owner, admin | `name`, `category`, `color?`             | additive    |
| `update-status`  | `projects:write` | owner, admin | `status`, `name?`, `color?`, `category?` |             |
| `reorder-status` | `projects:write` | owner, admin | `status`, `after?`                       |             |
| `delete-status`  | `projects:write` | owner, admin | `status`, `moveTo?`                      | destructive |

- `list-statuses` answers the statuses in board order. A guest reads only the projects they were
  added to.
- `create-status` puts the status at the end of the board; the color is `gray` unless given. A place
  in the middle is a second call to `reorder-status`, and both descriptions say so.
- `update-status` with none of `name`, `color`, `category` is a tool error and nothing is saved.
- `reorder-status` puts `status` right after `after`; without `after` it becomes the first one.
- `delete-status` of a status that holds tasks, the trashed ones too, needs `moveTo`.

## A status is chosen by its name

`status`, `after` and `moveTo` are names, compared inside the project ignoring letter case and outer
spaces. Names are not unique in a project, in the database or in REST, and stay so: `create-status`
and `update-status` accept a name that is already taken. A name that several statuses have then
chooses none of them, so one is renamed in the web app: a tool cannot tell them apart.

## Errors

A tool error (`isError`) carries the message of the service; a token without the scope answers HTTP
`403`, a call without a token `401`.

| Case                                                                                              | Message                                                                             |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| no status with the name                                                                           | `The project has no status named "QA"`                                              |
| several statuses with the name                                                                    | `Several statuses of the project are named "QA": rename one of them in the web app` |
| deletion of a status with tasks                                                                   | `The status holds tasks: name the status to move them to in moveTo`                 |
| a workspace the user is not in                                                                    | `Workspace not found`                                                               |
| a project the guest is not in                                                                     | `Project not found`                                                                 |
| a role the tool does not allow                                                                    | `Your role does not allow this`                                                     |
| an archived project, a required category, the limit, `after` or `moveTo` naming the status itself | as REST                                                                             |

The message of a deletion without a target changes in the REST answer too (it now names `moveTo`);
its code and `details` do not.
