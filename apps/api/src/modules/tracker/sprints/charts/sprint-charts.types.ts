import type { TaskEventChange } from '@atrium/shared'
import type { TaskChartRow } from '@modules/tracker/tasks'
import type { TaskChartEventRow } from '@modules/tracker/tasks/history'
import type { SprintRow } from '../sprints.types'

export interface BurndownInput {
  sprint: SprintRow
  tasks: readonly TaskChartRow[]
  events: readonly TaskChartEventRow[]
  timeZone: string
  now: Date
}

export interface TaskState {
  exists: boolean
  points: number
  sprintId: string | null
  isDone: boolean
}

export interface ChartEvent {
  taskId: string
  at: Date
  day: string
  isCompletionMove: boolean
  change: TaskEventChange
}

export interface TimelineStep {
  day: string
  isCompletionMove: boolean
  state: TaskState
}

export interface TaskTimeline {
  initial: TaskState
  steps: TimelineStep[]
}

export interface SprintTotals {
  scope: number
  remaining: number
}

export interface BurndownRange {
  startDay: string
  plannedDays: number
  days: string[]
}
