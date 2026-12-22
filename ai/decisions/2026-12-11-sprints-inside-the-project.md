# Sprints live inside a project and are switched on in its settings

Date: 2026-12-11 · Status: accepted

## Context

A team plans work in time boxes. A sprint can belong to the workspace and gather tasks of several
projects, or to one project. Not every project wants sprints.

## Decision

- A sprint belongs to one project (`sprints.project_id`), is numbered inside it
  (`Project.sprintCounter`, a number is never reused) and is `planned`, `active` or `completed`.
- A project switches sprints on with `sprintsEnabled`, set by its owner or admin. Switching off
  keeps every sprint and the sprint of every task; it only refuses new writes (`SPRINTS_DISABLED`)
  and stops the board from defaulting to the active sprint.
- One active sprint per project: checked under the project row lock and backed by a partial unique
  index (`state = 'active'`).
- A task is in at most one sprint (`Task.sprintId`); a subtask has the sprint and the points of its
  parent, so a parent change moves the subtasks with it.
- Starting fixes `startPoints`, completing fixes `completedPoints` and moves the open tasks
  (backlog, unstarted, started) to the next planned sprint or the backlog, each with a
  `sprint_changed` event.

## Consequences

- A burndown or a velocity chart reads the two fixed numbers and the task history, with no
  recounting.
- Deleting a planned sprint, like completing one, writes a history event for each task it frees.
- A task that spans projects cannot share a sprint: a sprint of the whole workspace would need its
  own model.

## Rejected

- A sprint of the workspace: tasks of several projects in one sprint, but statuses, points and the
  active sprint rule differ per project.
- A sprint without the switch: every project would show an empty sprint section.
- A many-to-many between tasks and sprints with a carry-over history: one sprint at a time is the
  model the team uses, and `sprint_changed` events already keep the trail.
