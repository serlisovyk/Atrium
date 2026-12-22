import type { CreateLabelRequest, UpdateLabelRequest } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  LABEL_SEED_SELECT,
  LABEL_SELECT,
  LABEL_ID_SELECT,
  LABEL_NAME_KEY_SELECT,
} from './labels.constants'

export type LabelRow = Prisma.LabelGetPayload<SelectQuery<typeof LABEL_SELECT>>

export type LabelSeedRow = Prisma.LabelGetPayload<
  SelectQuery<typeof LABEL_SEED_SELECT>
>

export type LabelIdRow = Prisma.LabelGetPayload<SelectQuery<typeof LABEL_ID_SELECT>>

export type LabelNameKeyRow = Prisma.LabelGetPayload<
  SelectQuery<typeof LABEL_NAME_KEY_SELECT>
>

export interface NewLabel extends CreateLabelRequest {
  nameKey: string
}

export interface LabelChanges extends UpdateLabelRequest {
  nameKey: string | undefined
}

export interface LabelChangedPayload {
  projectId: string
  label: LabelRow
}

export interface LabelDeletedPayload {
  projectId: string
  labelId: string
  taskCount: number
}
