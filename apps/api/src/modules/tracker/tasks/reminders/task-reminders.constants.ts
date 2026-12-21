import { OPEN_STATUS_CATEGORIES } from '@atrium/shared'
import type { Prisma } from '@common/prisma'

export const REMINDER_TASK_ORDER = [{ id: 'asc' }] as const

export const REMINDER_TASK_SELECT = {
  id: true,
  assigneeId: true,
  projectId: true,
  dueDate: true,
  project: { select: { workspaceId: true } },
} as const

export const REMINDABLE_TASK: Prisma.TaskWhereInput = {
  assigneeId: { not: null },
  deletedAt: null,
  status: { category: { in: [...OPEN_STATUS_CATEGORIES] } },
  project: { archivedAt: null },
}
