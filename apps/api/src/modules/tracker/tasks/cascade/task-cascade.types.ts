import type { StatusCategory } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  TASK_POINTS_SELECT,
  SPRINT_TASK_SELECT,
  TASK_ASSIGNMENT_SELECT,
} from './task-cascade.constants'

export interface StatusRef {
  id: string
  category: StatusCategory
}

export type TaskPoints = Prisma.TaskGetPayload<
  SelectQuery<typeof TASK_POINTS_SELECT>
>

export type SprintTask = Prisma.TaskGetPayload<
  SelectQuery<typeof SPRINT_TASK_SELECT>
>

export type AssignedTask = Prisma.TaskGetPayload<
  SelectQuery<typeof TASK_ASSIGNMENT_SELECT>
>
