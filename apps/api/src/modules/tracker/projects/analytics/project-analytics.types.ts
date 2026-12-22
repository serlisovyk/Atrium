import type {
  AnalyticsPeriod,
  StatusCategory,
  WorkloadCounts,
  WorkloadPerson,
} from '@atrium/shared'
import type { UserSummary } from '@modules/identity/users'
import type { TaskAssigneeLoad } from '@modules/tracker/tasks'
import type { TimeEntryPersonSum } from '@modules/tracker/time-entries'

export interface AnalyticsRange extends AnalyticsPeriod {
  weekStarts: string[]
}

export interface StatusCategoryRef {
  id: string
  category: StatusCategory
}

export interface WorkloadInput {
  loads: readonly TaskAssigneeLoad[]
  sums: readonly TimeEntryPersonSum[]
  accounts: ReadonlyMap<string, UserSummary>
}

export interface WorkloadRows {
  people: WorkloadPerson[]
  unassigned: WorkloadCounts
}
