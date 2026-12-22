# Limits on the projects and members of a workspace

**Behavior change (API contract and error texts of the web app).** `GET /projects` and the members
of a workspace are served whole, so `ai/rules/database.md` (Queries) wants the API to cap them on
write with a named constant. Author's decisions (2026-12-20): the same way as the small lists of a
project (MY-738); the board has no cap.

## API

| Route                             | Limit             | Constant                     | Error code                |
| --------------------------------- | ----------------- | ---------------------------- | ------------------------- |
| `POST /workspaces/:slug/projects` | 100 per workspace | `PROJECTS_PER_WORKSPACE_MAX` | `PROJECTS_LIMIT`          |
| `POST /invites/:token/accept`     | 200 per workspace | `WORKSPACE_MEMBERS_MAX`      | `WORKSPACE_MEMBERS_LIMIT` |

- A request that would be the limit plus one is `409` with the code of its row, in the error
  envelope, like `LABELS_LIMIT`; nothing is saved, no event is sent, the link is not spent. The last
  one under the limit is `2xx`.
- Projects count every project of the workspace, archived ones included (the list serves them). The
  sample project goes through the same create and is refused the same way. Members count every
  membership of the workspace, guests included. A user who is already a member and opens the link
  again is not refused: nothing is added.
- Rows of another workspace never count. Access is checked first: `404`, `401` and `403` are as
  before.
- Deleting a project or removing a member frees a place at once. Reads and the creation of the
  workspace itself (its owner is the first member) are not limited. `GET /projects` and
  `GET …/members` do not change.

## The board

`GET …/tasks/board` has no cap and no page: the columns need every open task of one project. See
`ai/decisions/2026-12-20-board-without-a-page.md`.

## Web

- The create-project form that gets `PROJECTS_LIMIT` shows under the form «У просторі вже максимум
  проєктів» ("The workspace has the most projects it can have").
- The invite page that gets `WORKSPACE_MEMBERS_LIMIT` on «Приєднатися» shows «У просторі вже
  максимум учасників» ("The workspace has the most members it can have") instead of the general join
  error; the button stays enabled.
- The sidebar, the assignee picker and the members screen still load their list whole.
