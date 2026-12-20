import type { WorkspaceRole } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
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
