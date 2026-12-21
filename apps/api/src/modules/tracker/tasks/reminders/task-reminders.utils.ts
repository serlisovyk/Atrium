import type { ReminderTaskRow, TaskReminderTarget } from './task-reminders.types'

export function toReminderTargets(
  rows: readonly ReminderTaskRow[],
): TaskReminderTarget[] {
  return rows.flatMap(({ id, assigneeId, projectId, dueDate, project }) => {
    if (assigneeId === null || dueDate === null) return []

    return [{ id, assigneeId, projectId, workspaceId: project.workspaceId, dueDate }]
  })
}
