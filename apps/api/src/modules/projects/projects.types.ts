import type { WorkspaceRole } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { PROJECT_SELECT, STATUS_SEED_SELECT } from './projects.constants'

export type ProjectRow = Prisma.ProjectGetPayload<SelectQuery<typeof PROJECT_SELECT>>

export interface ProjectVisibility {
  workspace: { id: string }
  role: WorkspaceRole
}

export type StatusSeed = Prisma.StatusGetPayload<
  SelectQuery<typeof STATUS_SEED_SELECT>
>
