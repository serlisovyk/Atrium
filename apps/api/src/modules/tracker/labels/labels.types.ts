import type { Prisma, SelectQuery } from '@common/prisma'
import type { LABEL_SELECT } from './labels.constants'

export type LabelRow = Prisma.LabelGetPayload<SelectQuery<typeof LABEL_SELECT>>
