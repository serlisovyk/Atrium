# Icons of a workspace and a project in the API

MY-555. Follows the avatar (`2026-12-22-my-554-api-account-avatar`). Spec:
`ai/superpowers/specs/2026-12-22-my-555-api-workspace-project-icons.md`; decisions
`s3-file-storage`, `uploads-are-confirmed-by-the-api`, `file-links-signed-by-the-hour`.

## Model

`workspaces.icon_file_id` and `projects.icon_file_id`: nullable, unique, a reference to `files` with
`ON DELETE SET NULL`. One migration, additive.

## Setting and removal

- `PUT` and `DELETE` `.../icon`. The workspace ones are methods of its controller with the logic in
  `WorkspacesIconService`. The project ones live in their own module `tracker/projects/icon`:
  `ProjectsModule` is reached by the maintenance console script, which runs with no queue, so it
  must not import the assignment of files (it brings the worker of `file-removal`).
- One transaction: lock the row of the workspace or project (`FOR UPDATE`, answering the current
  icon), `FileAssignmentService.assertTakeable` with the workspace, write, release the old file, the
  audit record. After the commit: the removal is queued, then the event is emitted.
- `assertTakeable` already takes a `workspaceId`, so nothing is added to it. The uploader must be
  the caller, as for the avatar: a file id is then never enough to use another person's upload, and
  the upload and the setting are one gesture of one person.
- A `project_icon` file of the same workspace may already be the icon of another project (the avatar
  cannot meet this): the unique index refuses it and the service answers `409` `CONFLICT`.
- Rights: the role list and `ProjectAccessService.findForWrite` of the project settings, so an
  archived project refuses a change and keeps its icon.

## Audit and event

The record is the one of a rename (`workspace_renamed`, `project_renamed`), `from` and `to` both the
unchanged name, plus `icon`: `set` or `removed`, which tells it apart. A project sends
`project:updated`. A rename of a workspace sends no socket event, so its icon sends none.

## Answers

The guard of every workspace route and `ProjectAccessService` keep their lean selects; only the
answers below select the icon. `FileLinksService.createUrlLookup` signs each distinct file once, for
the avatars and, through `platform/files/icons` (`IconUrlsService`), the icons.

| Answer                                           | `iconUrl` | Why                                 |
| ------------------------------------------------ | --------- | ----------------------------------- |
| workspaces: list, open, create, change, transfer | yes       | the workspace as an object          |
| projects: list, open, create, change, archive    | yes       | the project as an object            |
| project restore, sample project                  | yes       | the same                            |
| `project:*` socket events that carry a project   | yes       | the same                            |
| search, `projects[]`                             | yes       | the web shows them with an icon     |
| search, the project of a task or a comment       | no        | a key and a name inside another row |
| invite preview                                   | no        | only the name and slug, no icon     |
| notifications, saved items                       | no        | names beside an icon of the type    |
| task trash, my tasks, timer, time reports        | no        | at most a key, a name or a slug     |
| session, account, admin                          | no        | they carry no workspace or project  |
| MCP tool results                                 | dropped   | the interceptor of `identity/mcp`   |

## Removal

- A replaced or removed icon is released and queued.
- Removing a project answers its icon from the deleted row into the bus event; a listener of
  `tracker/projects/icon` releases and queues it. A crash in between leaves the file to the sweep.
- Removing a workspace already removes every file of the workspace.
- A soft deletion (the trash) is of tasks only and touches no icon.
- The nightly sweep takes unused files of the three picture purposes; the condition names the three
  back relations of `files`.

## Image

The two icon purposes are enlarged to 256×256 as the avatar is.

## Commits

1. `docs:` this plan and the spec.
2. `feat:` an icon is 256×256.
3. `refactor:` one lookup of picture links in `FileLinksService`.
4. `feat:` the columns, `iconUrl` in the answers, hidden from MCP.
5. `feat:` the endpoints and the removal.
6. `feat:` the nightly sweep of unused icons.
7. `docs:` rules and maps.

## Verification

E2e on the fake Prisma, storage and queue; integration on PostgreSQL, Redis and the storage (query
counts, two changes at once, the sweep); the migration on a database with rows and on an empty one
with the drift check; curl on a running server; `pnpm verify`.
