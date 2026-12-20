import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  TRASHED_ACCESS_SELECT,
  TRASHED_TASK_SELECT,
} from './task-trash.constants'

export type TrashedTaskRow = Prisma.TaskGetPayload<
  SelectQuery<typeof TRASHED_TASK_SELECT>
>

export type TrashedAccessRow = Prisma.TaskGetPayload<
  SelectQuery<typeof TRASHED_ACCESS_SELECT>
>

export interface TaskSubtaskCountRow {
  parentId: string | null
  count: number
}
