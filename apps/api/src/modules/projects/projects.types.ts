import type { Prisma, SelectQuery } from '@common/prisma'
import type { PROJECT_SELECT, STATUS_SEED_SELECT } from './projects.constants'

export type ProjectRow = Prisma.ProjectGetPayload<SelectQuery<typeof PROJECT_SELECT>>

export type StatusSeed = Prisma.StatusGetPayload<
  SelectQuery<typeof STATUS_SEED_SELECT>
>
