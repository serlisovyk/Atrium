# Task template events

Spec for MY-648: the task templates of a project are sent to the project room, like the labels. No
new endpoint, no change to a request or a response.

## API

- After the commit of `POST`, `PATCH` and `DELETE .../task-templates`, the project room gets one
  event:
  - `task-template:created` and `task-template:updated`: `{ originId, projectId, template }`, the
    template is the `TaskTemplate` of the response;
  - `task-template:deleted`: `{ originId, projectId, templateId }`.
- `originId` is the `x-tab-id` of the request, `null` without it. Only the room of that project
  receives the event: not the workspace room, not another project.
- A refused write (validation, `403`, `404`, `409`, an archived project) sends nothing. Making a
  task from a template sends only the task events it already sent.
- A deleted label changes the templates silently, as before: the web app refreshes them on
  `label:*`.

## Web

- A `task-template:*` event of the open project (not of this tab) refreshes the templates of the
  project: the «Шаблони» section and the «Шаблон» field of «Нова задача» (and the «З шаблону…» item
  of a board column) show the change without a reload.
- An event of another project, or the echo of this tab's own change, does nothing.
- A template deleted while the «Нова задача» dialog is open: the field falls back to «Без шаблону»
  at once, what was typed stays and the task is made as a plain one. No error is shown (the alert
  stays for the case when the event did not arrive).
