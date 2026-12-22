import type { z } from 'zod'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { projectGuestToolSchema } from './project-guests.schema'
import type { PROJECT_GUEST_SELECT } from './project-guests.constants'

export type ProjectGuestRow = Prisma.ProjectGuestGetPayload<
  SelectQuery<typeof PROJECT_GUEST_SELECT>
>

export interface ProjectGuestAddedPayload {
  workspaceId: string
  projectId: string
  userId: string
  actorId: string
  addedAt: string
}

export interface ProjectGuestRemovedPayload {
  workspaceId: string
  projectId: string
  userId: string
  resyncProjectIds: string[]
}

export type ProjectGuestToolInput = z.infer<typeof projectGuestToolSchema>
