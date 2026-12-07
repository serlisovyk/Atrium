import type { Prisma, SelectQuery } from '@common/prisma'
import type { PROJECT_SELECT } from './projects.constants'

export type ProjectRow = Prisma.ProjectGetPayload<SelectQuery<typeof PROJECT_SELECT>>
