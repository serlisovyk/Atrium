import type { NotificationType } from '@atrium/shared'
import type { TaskReminderTarget } from '@modules/tracker/tasks/reminders'
import { addDays, toDateOnly } from '@shared/utils'
import type { TaskNotification } from '../notifications.types'

export function toToday(now: Date): Date {
  return new Date(toDateOnly(now))
}

export function toTomorrow(now: Date): Date {
  return new Date(addDays(toDateOnly(now), 1))
}

export function toReminderNotifications(
  type: NotificationType,
  targets: readonly TaskReminderTarget[],
): TaskNotification[] {
  return targets.map(({ id, assigneeId, projectId, workspaceId, dueDate }) => ({
    userId: assigneeId,
    type,
    workspaceId,
    projectId,
    taskId: id,
    data: { dueDate: toDateOnly(dueDate) },
  }))
}
