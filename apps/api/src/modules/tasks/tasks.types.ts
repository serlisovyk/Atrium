import type { StatusCategory, Task } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { TASK_ACCESS_SELECT, TASK_SELECT } from './tasks.constants'

export type TaskRow = Prisma.TaskGetPayload<SelectQuery<typeof TASK_SELECT>>

export type TaskAccessRow = Prisma.TaskGetPayload<
  SelectQuery<typeof TASK_ACCESS_SELECT>
>

export type SubtaskProgress = Task['subtaskProgress']

export interface NewTaskStatus {
  statusId: string
  category: StatusCategory
}

export type TaskSnapshotSource = Pick<
  TaskRow,
  | 'title'
  | 'description'
  | 'statusId'
  | 'assigneeId'
  | 'dueDate'
  | 'estimateMinutes'
  | 'priority'
  | 'parentId'
>

export type TaskSnapshot = Omit<TaskSnapshotSource, 'dueDate'> & {
  dueDate: string | null
  category: StatusCategory
}
