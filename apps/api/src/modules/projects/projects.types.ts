import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  LABEL_SEED_SELECT,
  PROJECT_SELECT,
  STATUS_SEED_SELECT,
} from './projects.constants'

export type ProjectRow = Prisma.ProjectGetPayload<SelectQuery<typeof PROJECT_SELECT>>

export type LabelSeed = Prisma.LabelGetPayload<SelectQuery<typeof LABEL_SEED_SELECT>>

export interface ProjectSeeds {
  statusSeeds: readonly StatusSeed[]
  labelSeeds: readonly LabelSeed[]
}

export type StatusSeed = Prisma.StatusGetPayload<
  SelectQuery<typeof STATUS_SEED_SELECT>
>
