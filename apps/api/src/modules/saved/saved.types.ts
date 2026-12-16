import type { Prisma, SelectQuery } from '@common/prisma'
import type { SAVED_SELECT } from './saved.constants'

export type SavedRow = Prisma.SavedItemGetPayload<SelectQuery<typeof SAVED_SELECT>>

export interface SavedTaskRef {
  taskId: string | null
}

export interface SavedProjectRef {
  projectId: string | null
}

export interface TaskProjectRef {
  projectId: string
}
