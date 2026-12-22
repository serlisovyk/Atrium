# Sample project for a new workspace

Spec for MY-639: one endpoint that fills an empty workspace with a ready project, so that the board,
the statuses and the subtasks can be seen without inventing a project first. The API only: the
first-steps screen is MY-640.

## The endpoint

`POST /api/v1/workspaces/:slug/projects/sample` with a body `{}` -> `201 { project }`, the same
response and the same realtime event as `POST /api/v1/workspaces/:slug/projects`.

- Who: `owner` and `admin`. A `member` is `403`; another workspace, or one the caller is not in, is
  `404`. No token is `401`.
- The project is named after the caller's `language` (`uk`: "Приклад", `en`: "Sample") and gets the
  default statuses, a few labels and 8 to 12 tasks in every status category.
- The caller is the assignee of the tasks and the author of their history; the other members are not
  touched.
- Any number of samples may be created, each with a new key. No "a sample exists" state is stored. A
  sample is removed with the ordinary project deletion.

## The key

The key is the first free of `DEMO`, `DEMOA`, ... `DEMOZ` (the project key allows letters only).
Keys of archived projects count as taken; a deleted project is gone, so its key is free again. All
27 taken: `409` with the error code `SAMPLE_KEYS_EXHAUSTED`.

## The tasks

Numbers run on from 1 (`KEY-1`, `KEY-2`, ...), each task has its creation event in the history, the
ranks are the ordinary ones. The tasks have: subtasks, priorities, due dates, estimates, labels,
markdown descriptions that say what can be done with the task. Texts are in the language of the
caller.

## Not in this task

A guided tour, a sample sprint, a sample for a workspace that is not empty only (any workspace may
have one), a limit of samples, the first-steps screen.
