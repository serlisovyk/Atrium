import type {
  Sprint,
  TimeReport,
  TimeReportDays,
  TimeReportPerson,
  TimeReportTask,
} from '@atrium/shared'
import type { PeriodEdit } from './period-edit.types'

export interface TimeReportProps {
  projectKey: string
  hasSprints: boolean
}

export interface TimeReportFiltersProps {
  sprints: readonly Sprint[]
  sprintValue: string
  days: TimeReportDays
  onSprintChange: (sprintId: string) => void
  onDayChange: (edit: PeriodEdit) => void
}

export interface TimeReportContentProps {
  report: TimeReport
  projectKey: string
}

export interface TimeReportPeopleProps {
  people: readonly TimeReportPerson[]
  spentMinutes: number
  taskCount: number
}

export interface TimeReportTasksProps {
  tasks: readonly TimeReportTask[]
  estimateMinutes: number
  spentMinutes: number
  projectKey: string
}

export interface TimeReportTaskRowProps {
  task: TimeReportTask
  projectKey: string
}

export interface TimeReportDifferenceProps {
  difference: number | null
}
