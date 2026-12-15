import type { Prisma, SelectQuery } from '@common/prisma'
import type { PROJECT_SELECT } from './projects.constants'

export type ProjectRow = Prisma.ProjectGetPayload<SelectQuery<typeof PROJECT_SELECT>>

export interface NewProject {
  workspaceId: string
  name: string
  key: string
  description: string
}
