import type { z } from 'zod'
import type { WorkspaceRole } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { projectToolSchema } from './project-access.schema'
import type { PROJECT_ARCHIVED_SELECT } from './project-access.constants'

export type ProjectArchivedRow = Prisma.ProjectGetPayload<
  SelectQuery<typeof PROJECT_ARCHIVED_SELECT>
>

export interface VisibilityWorkspace {
  id: string
}

export interface ProjectVisibility {
  workspace: VisibilityWorkspace
  role: WorkspaceRole
}

export type ProjectToolInput = z.infer<typeof projectToolSchema>
