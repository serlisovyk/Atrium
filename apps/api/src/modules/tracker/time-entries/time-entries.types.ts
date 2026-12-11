import type { Prisma, SelectQuery } from '@common/prisma'
import type { TIME_ENTRY_SELECT } from './time-entries.constants'

export type TimeEntryRow = Prisma.TimeEntryGetPayload<
  SelectQuery<typeof TIME_ENTRY_SELECT>
>
