import type { Prisma, SelectQuery } from '@common/prisma'
import type { TIME_ENTRY_SELECT } from './time-entries.constants'

export type TimeEntryRow = Prisma.TimeEntryGetPayload<
  SelectQuery<typeof TIME_ENTRY_SELECT>
>

export interface TimeEntryAuthorSum {
  taskId: string
  authorId: string
  minutes: number
}

export interface TimeEntryDaySum extends TimeEntryAuthorSum {
  date: Date
}

export type TimeEntryPersonSum = Omit<TimeEntryAuthorSum, 'taskId'>

export type NewTimeEntry = Prisma.TimeEntryUncheckedCreateInput

export type TimeEntryChanges = Prisma.TimeEntryUncheckedUpdateInput
