import type { z } from 'zod'
import type { Project } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  createProjectToolSchema,
  projectToolSchema,
  listProjectsToolSchema,
  updateProjectToolSchema,
} from './projects.schema'
import type {
  PROJECT_LIST_SELECT,
  PROJECT_REF_SELECT,
  PROJECT_SELECT,
} from './projects.constants'

export type ProjectRow = Prisma.ProjectGetPayload<SelectQuery<typeof PROJECT_SELECT>>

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
}

export type ProjectToolInput = z.infer<typeof projectToolSchema>

export type ListProjectsToolInput = z.infer<typeof listProjectsToolSchema>

export type CreateProjectToolInput = z.infer<typeof createProjectToolSchema>

export type UpdateProjectToolInput = z.infer<typeof updateProjectToolSchema>
