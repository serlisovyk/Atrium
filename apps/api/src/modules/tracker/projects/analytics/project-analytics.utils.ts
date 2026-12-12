import {
  STATUS_CATEGORY,
  TASK_PRIORITY,
  type AnalyticsCategoryCount,
  type AnalyticsCycleTime,
  type AnalyticsPriorityCount,
  type AnalyticsWeek,
  type StatusCategory,
} from '@atrium/shared'
import type { TaskPriorityCount, TaskStatusCount } from '@modules/tracker/tasks'
import type {
  TaskCycleStats,
  TaskWeekCompletion,
} from '@modules/tracker/tasks/history'
import { DAYS_PER_WEEK, SECONDS_PER_MINUTE } from '@shared/constants'
import { addDays, toDayOf } from '@shared/utils'
import { MONDAY_OFFSET } from './project-analytics.constants'
import type { AnalyticsRange, StatusCategoryRef } from './project-analytics.types'

export function toWeekStart(day: string): string {
  const weekday = new Date(Date.parse(day)).getUTCDay()

  const sinceMonday = (weekday + MONDAY_OFFSET) % DAYS_PER_WEEK

  return addDays(day, -sinceMonday)
}

export function toRange(now: Date, weeks: number, timeZone: string): AnalyticsRange {
  const to = toDayOf(timeZone)(now)

  const currentWeek = toWeekStart(to)

  const weekStarts = Array.from({ length: weeks }, (_, index) =>
    addDays(currentWeek, (index - weeks + 1) * DAYS_PER_WEEK),
  )

  const from = weekStarts[0] ?? currentWeek

  return { from, to, weeks, timeZone, weekStarts }
}

export function toThroughput(
  weekStarts: readonly string[],
  rows: readonly TaskWeekCompletion[],
): AnalyticsWeek[] {
  const completedByWeek = new Map(rows.map((row) => [row.weekStart, row.completed]))

  return weekStarts.map((weekStart) => ({
    weekStart,
    completed: completedByWeek.get(weekStart) ?? 0,
  }))
}

function toMinutes(seconds: number | null): number | null {
  if (seconds === null) return null

  return Math.round(seconds / SECONDS_PER_MINUTE)
}

export function toCycleTime(row: TaskCycleStats): AnalyticsCycleTime {
  return {
    tasks: row.tasks,
    averageMinutes: toMinutes(row.averageSeconds),
    medianMinutes: toMinutes(row.medianSeconds),
  }
}

export function toCategoryCounts(
  groups: readonly TaskStatusCount[],
  statuses: readonly StatusCategoryRef[],
): AnalyticsCategoryCount[] {
  const categoryOf = new Map(statuses.map(({ id, category }) => [id, category]))

  const totals = new Map<StatusCategory, number>()

  for (const { statusId, count } of groups) {
    const category = categoryOf.get(statusId)

    if (category) totals.set(category, (totals.get(category) ?? 0) + count)
  }

  return Object.values(STATUS_CATEGORY).map((category) => ({
    category,
    count: totals.get(category) ?? 0,
  }))
}

export function toPriorityCounts(
  groups: readonly TaskPriorityCount[],
): AnalyticsPriorityCount[] {
  const countOf = new Map(groups.map(({ priority, count }) => [priority, count]))

  return Object.values(TASK_PRIORITY).map((priority) => ({
    priority,
    count: countOf.get(priority) ?? 0,
  }))
}
