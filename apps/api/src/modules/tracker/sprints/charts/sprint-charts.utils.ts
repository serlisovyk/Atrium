import {
  STATUS_CATEGORY,
  SPRINT_BURNDOWN_DAYS_MAX,
  SPRINT_STATE,
  TASK_EVENT_TYPE,
  taskEventChangeSchema,
  type Burndown,
  type BurndownDay,
  type TaskEventChange,
  type VelocitySprint,
} from '@atrium/shared'
import type { TaskChartRow } from '@modules/tracker/tasks'
import type { TaskChartEventRow } from '@modules/tracker/tasks/history'
import { MS_PER_DAY } from '@shared/constants'
import { toDateOnly } from '../sprints.utils'
import type { SprintRow } from '../sprints.types'
import {
  IDEAL_DECIMALS_FACTOR,
  SPRINT_COMPLETION_WINDOW_MS,
  SPRINT_DAY_FORMAT_LOCALE,
} from './sprint-charts.constants'
import type {
  BurndownInput,
  BurndownRange,
  ChartEvent,
  SprintTotals,
  TaskState,
  TaskTimeline,
  TimelineStep,
} from './sprint-charts.types'

export function toVelocitySprint(row: SprintRow): VelocitySprint {
  const { id, number, name } = row

  const startPoints = row.startPoints ?? 0

  const completedPoints = row.completedPoints ?? 0

  return { id, number, name, startPoints, completedPoints }
}

export function toDayOf(timeZone: string): (date: Date) => string {
  const format = new Intl.DateTimeFormat(SPRINT_DAY_FORMAT_LOCALE, {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })

  return (date) => format.format(date)
}

export function addDays(day: string, count: number): string {
  const shifted = new Date(Date.parse(day) + count * MS_PER_DAY)

  const shiftedDay = toDateOnly(shifted) ?? day

  return shiftedDay
}

export function countDays(first: string, last: string): number {
  const gap = Math.round((Date.parse(last) - Date.parse(first)) / MS_PER_DAY)

  const count = gap + 1

  return count
}

export function toStateBefore(state: TaskState, change: TaskEventChange): TaskState {
  switch (change.type) {
    case TASK_EVENT_TYPE.CREATED:
      return { ...state, exists: false }
    case TASK_EVENT_TYPE.POINTS_CHANGED: {
      const points = change.before.points ?? 0

      return { ...state, points }
    }
    case TASK_EVENT_TYPE.SPRINT_CHANGED:
      return { ...state, sprintId: change.before.sprintId }
    case TASK_EVENT_TYPE.STATUS_CHANGED: {
      const isDone = change.before.category === STATUS_CATEGORY.DONE

      return { ...state, isDone }
    }
    default:
      return state
  }
}

export function toCompletionMatcher(
  sprint: SprintRow,
  cutoff: Date,
): (at: Date, change: TaskEventChange) => boolean {
  const isCompleted = sprint.state === SPRINT_STATE.COMPLETED

  return (at, change) => {
    if (!isCompleted || at < cutoff) return false

    if (change.type !== TASK_EVENT_TYPE.SPRINT_CHANGED) return false

    const isLeaving =
      change.before.sprintId === sprint.id && change.after.sprintId !== sprint.id

    return isLeaving
  }
}

export function toChartEvents(
  rows: readonly TaskChartEventRow[],
  toDay: (date: Date) => string,
  isCompletionMove: (at: Date, change: TaskEventChange) => boolean,
): ChartEvent[] {
  const events: ChartEvent[] = []

  for (const row of rows) {
    const parsed = taskEventChangeSchema.safeParse({
      type: row.type,
      before: row.before,
      after: row.after,
    })

    if (!parsed.success) continue

    events.push({
      taskId: row.taskId,
      at: row.createdAt,
      day: toDay(row.createdAt),
      isCompletionMove: isCompletionMove(row.createdAt, parsed.data),
      change: parsed.data,
    })
  }

  return events
}

export function toTimeline(
  task: TaskChartRow,
  events: readonly ChartEvent[],
): TaskTimeline {
  let state: TaskState = {
    exists: true,
    points: task.points ?? 0,
    sprintId: task.sprintId,
    isDone: task.status.category === STATUS_CATEGORY.DONE,
  }

  const steps: TimelineStep[] = []

  for (const event of events.toReversed()) {
    steps.push({
      day: event.day,
      isCompletionMove: event.isCompletionMove,
      state,
    })

    state = toStateBefore(state, event.change)
  }

  const ordered = steps.toReversed()

  return { initial: state, steps: ordered }
}

export function toStateAt(timeline: TaskTimeline, day: string): TaskState {
  let state = timeline.initial

  for (const step of timeline.steps) {
    const isCounted = step.day <= day && !step.isCompletionMove

    if (isCounted) state = step.state
  }

  return state
}

export function toTotals(
  timelines: readonly TaskTimeline[],
  sprintId: string,
  day: string,
): SprintTotals {
  let scope = 0
  let remaining = 0

  for (const timeline of timelines) {
    const state = toStateAt(timeline, day)

    const isInSprint = state.exists && state.sprintId === sprintId

    if (!isInSprint) continue

    scope += state.points

    if (!state.isDone) remaining += state.points
  }

  return { scope, remaining }
}

export function toIdeal(
  startPoints: number,
  plannedDays: number,
  index: number,
): number {
  const daysLeft = Math.max(plannedDays - (index + 1), 0)

  const ideal = (startPoints * daysLeft) / plannedDays

  const rounded = Math.round(ideal * IDEAL_DECIMALS_FACTOR) / IDEAL_DECIMALS_FACTOR

  return rounded
}

export function toCutoff(sprint: SprintRow, now: Date): Date {
  if (sprint.state !== SPRINT_STATE.COMPLETED) return now

  const completedAt = sprint.updatedAt.getTime()

  return new Date(completedAt - SPRINT_COMPLETION_WINDOW_MS)
}

export function toRange(sprint: SprintRow, boundaryDay: string): BurndownRange {
  const startDay = toDateOnly(sprint.startDate) ?? boundaryDay

  const plannedLast = toDateOnly(sprint.endDate) ?? boundaryDay

  const lastDay = [startDay, plannedLast, boundaryDay].toSorted().at(-1) ?? startDay

  const plannedDays = Math.max(countDays(startDay, plannedLast), 1)

  const count = Math.min(countDays(startDay, lastDay), SPRINT_BURNDOWN_DAYS_MAX)

  const days = Array.from({ length: count }, (_, index) => addDays(startDay, index))

  return { startDay, plannedDays, days }
}

export function toBurndown(input: BurndownInput): Burndown {
  const { sprint, tasks, events, timeZone, now } = input

  const toDay = toDayOf(timeZone)

  const cutoff = toCutoff(sprint, now)

  const boundaryDay = toDay(cutoff)

  const { plannedDays, days } = toRange(sprint, boundaryDay)

  const chartEvents = toChartEvents(
    events,
    toDay,
    toCompletionMatcher(sprint, cutoff),
  )

  const timelines = tasks.map((task) =>
    toTimeline(
      task,
      chartEvents.filter((event) => event.taskId === task.id),
    ),
  )

  const startPoints = sprint.startPoints ?? 0

  const burndownDays = days.map((day, index): BurndownDay => {
    const ideal = toIdeal(startPoints, plannedDays, index)

    if (day > boundaryDay) {
      return { date: day, scope: null, remaining: null, ideal }
    }

    const { scope, remaining } = toTotals(timelines, sprint.id, day)

    return { date: day, scope, remaining, ideal }
  })

  return { sprintId: sprint.id, startPoints, days: burndownDays }
}
