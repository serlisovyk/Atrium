import type { TimeReportPeriod, TimeReportSprint } from '@atrium/shared'
import type { UserSummary } from '@modules/identity/users'
import type { TaskReportRow } from '@modules/tracker/tasks'
import type {
  TimeEntryAuthorSum,
  TimeEntryDaySum,
} from '@modules/tracker/time-entries'

export interface ReportDays {
  from: string
  to: string
}

export interface ParentLink {
  id: string
  parentId: string | null
}

export interface SprintMove {
  day: string
  sprintId: string | null
}

export interface SprintTimeline {
  initial: string | null
  steps: SprintMove[]
}

export interface SprintSumsInput {
  entries: readonly TimeEntryDaySum[]
  parentOf: ReadonlyMap<string, string>
  timelines: ReadonlyMap<string, SprintTimeline>
  sprintId: string
}

export interface SprintRowsInput {
  tasks: readonly TaskReportRow[]
  sums: readonly TimeEntryAuthorSum[]
  timelines: ReadonlyMap<string, SprintTimeline>
  sprintId: string
  lastDay: string
}

export interface ReportViewer {
  userId: string
  canSeeAll: boolean
}

export interface TimeReportInput {
  period: TimeReportPeriod
  sprint: TimeReportSprint | null
  projectKey: string
  tasks: readonly TaskReportRow[]
  sums: readonly TimeEntryAuthorSum[]
  accounts: ReadonlyMap<string, UserSummary>
  viewer: ReportViewer
}
