import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  SAVED_SELECT,
  SAVED_TASK_REF_SELECT,
  SAVED_PROJECT_REF_SELECT,
  TASK_PROJECT_REF_SELECT,
} from './saved.constants'

export type SavedRow = Prisma.SavedItemGetPayload<SelectQuery<typeof SAVED_SELECT>>

export type SavedTaskRef = Prisma.SavedItemGetPayload<
  SelectQuery<typeof SAVED_TASK_REF_SELECT>
>

export type SavedProjectRef = Prisma.SavedItemGetPayload<
  SelectQuery<typeof SAVED_PROJECT_REF_SELECT>
>

export type TaskProjectRef = Prisma.TaskGetPayload<
  SelectQuery<typeof TASK_PROJECT_REF_SELECT>
>
