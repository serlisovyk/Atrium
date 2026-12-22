import type { z } from 'zod'
import type { Project } from '@atrium/shared'
import type { IconLink, WithIconUrl } from '@modules/platform/files/icons'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  createProjectToolSchema,
  listProjectsToolSchema,
  updateProjectToolSchema,
} from './projects.schema'
import type {
  PROJECT_ICON_SELECT,
  PROJECT_LIST_SELECT,
  PROJECT_REF_SELECT,
  PROJECT_SELECT,
  PROJECT_WITH_ICON_SELECT,
} from './projects.constants'

export type ProjectRow = Prisma.ProjectGetPayload<SelectQuery<typeof PROJECT_SELECT>>

export type ProjectWithIconRow = Prisma.ProjectGetPayload<
  SelectQuery<typeof PROJECT_WITH_ICON_SELECT>
>

export interface ProjectViewRow extends ProjectRow, IconLink {}

export type ProjectIconRow = Prisma.ProjectGetPayload<
  SelectQuery<typeof PROJECT_ICON_SELECT>
>

export type ProjectListRow = Prisma.ProjectGetPayload<
  SelectQuery<typeof PROJECT_LIST_SELECT>
>

export type ProjectRefRow = Prisma.ProjectGetPayload<
  SelectQuery<typeof PROJECT_REF_SELECT>
>

export interface NewProject {
  workspaceId: string
  name: string
  key: string
  description: string
}

export interface ProjectChangedPayload {
  workspaceId: string
  project: Project
}

export interface ProjectDeletedPayload {
  workspaceId: string
  projectId: string
  userIds: string[]
  iconFileId: string | null
}

export type ListProjectsToolInput = z.infer<typeof listProjectsToolSchema>

export type CreateProjectToolInput = z.infer<typeof createProjectToolSchema>

export type UpdateProjectToolInput = z.infer<typeof updateProjectToolSchema>

export type ProjectListViewRow = WithIconUrl<ProjectListRow>
