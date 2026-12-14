import { OPEN_STATUS_CATEGORIES } from '@atrium/shared'
import type { AnalyticsFigures, AnalyticsSummary } from '../../types'

export function toAnalyticsFigures(analytics: AnalyticsSummary): AnalyticsFigures {
  const { tasks, throughput, cycleTime, spentMinutes } = analytics

  const openTasks = tasks.byCategory
    .filter(({ category }) =>
      OPEN_STATUS_CATEGORIES.some((open) => open === category),
    )
    .reduce((sum, { count }) => sum + count, 0)

  const completedThisWeek = throughput.at(-1)?.completed ?? 0

  return {
    openTasks,
    overdueTasks: tasks.overdue,
    completedThisWeek,
    averageCycleMinutes: cycleTime.averageMinutes,
    medianCycleMinutes: cycleTime.medianMinutes,
    cycleTasks: cycleTime.tasks,
    spentMinutes,
  }
}
