import type { Prisma, SelectQuery } from '@common/prisma'
import type { REMINDER_TASK_SELECT } from './task-reminders.constants'

export type ReminderTaskRow = Prisma.TaskGetPayload<
  SelectQuery<typeof REMINDER_TASK_SELECT>
>

export interface TaskReminderTarget {
  id: string
  assigneeId: string
  projectId: string
  workspaceId: string
  dueDate: Date
}
