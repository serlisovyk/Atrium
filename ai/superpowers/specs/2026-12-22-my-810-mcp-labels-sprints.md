# MCP tools of labels and sprints, labels and a sprint of a task

**Behavior change (new MCP tools and inputs).** An AI client with a personal access token reads the
labels and sprints of a project and names them when it creates or changes a task. The endpoint, the
token and the errors are those of the MCP endpoint spec (`2026-12-21-my-544-api-mcp-endpoint.md`),
the task tools those of `2026-12-22-my-549-mcp-task-tools.md`.

## New tools

| Tool           | Scope           | Roles      | Input         | Hint      |
| -------------- | --------------- | ---------- | ------------- | --------- |
| `list-labels`  | `projects:read` | any member | `slug`, `key` | read-only |
| `list-sprints` | `projects:read` | any member | `slug`, `key` | read-only |

The result is the JSON of the REST answer as one text item: `{ labels }` in the order of names,
`{ sprints }` in the order of numbers. A guest reads only the projects they were added to. A project
with sprints switched off still lists the sprints it has, as REST. Labels and sprints are not
created, changed or deleted through MCP by these tools.

## New inputs of the task tools

| Input    | `create-task`      | `update-task`                     |
| -------- | ------------------ | --------------------------------- |
| `sprint` | a name or `active` | a name, `active` or `null`        |
| `labels` | a list of names    | a list of names; `[]` clears them |

- Names are compared inside the project ignoring letter case and outer spaces.
- `active` is the running sprint of the project, whatever sprint is named so.
- A name matches planned and running sprints only. Sprint names are not unique: a name that two of
  them have chooses neither.
- `null` takes the task, with its subtasks, out of its sprint.
- `labels` replaces the labels of the task, and the description of the tool says so: to add one,
  read the task and send all names. A name sent twice is one label.
- Without `sprint` a new task is in no sprint, a subtask in the sprint of its parent. A sprint for a
  subtask is refused as REST refuses it, once the name is found.
- `update-task` with only `sprint` or only `labels` is a change.
- The role rules are those of REST: a guest has neither tool.

The descriptions of `list-tasks`, `get-task` and `get-board` say that `list-labels` names `labelIds`
and `list-sprints` names `sprintId`; both need `projects:read`. The `sprint` filter of `list-tasks`
and `get-board` does not change.

## Errors

A tool error (`isError`) carries the message of the service; a token without the scope answers HTTP
`403`. Nothing is saved when a name is not resolved.

| Case                                   | Message                                                                                                                                         |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| no label with a name                   | `The project has no label named "QA"`                                                                                                           |
| no sprint with the name                | `The project has no sprint named "QA"`                                                                                                          |
| several planned or running sprints     | `Several sprints of the project are named "QA": …` and what to do: rename the planned ones in the web app, or send `active` for the running one |
| only finished sprints have the name    | `The sprint "QA" is finished: a task goes only into a planned or a running sprint`                                                              |
| `active` without a running sprint      | `The project has no running sprint: start one in the web app or name a planned sprint`                                                          |
| sprints switched off, a sprint subtask | as REST                                                                                                                                         |
