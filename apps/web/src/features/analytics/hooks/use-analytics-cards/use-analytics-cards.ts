import { useTranslation } from 'react-i18next'
import { formatEstimate, useEstimateUnits } from '@features/tasks'
import type { AnalyticsCardData, AnalyticsSummary } from '../../types'
import { toAnalyticsFigures } from '../../utils'

export function useAnalyticsCards(analytics: AnalyticsSummary): AnalyticsCardData[] {
  const { t } = useTranslation()

  const units = useEstimateUnits()

  const {
    openTasks,
    overdueTasks,
    completedThisWeek,
    averageCycleMinutes,
    medianCycleMinutes,
    cycleTasks,
    spentMinutes,
  } = toAnalyticsFigures(analytics)

  const hasCycle = averageCycleMinutes !== null

  const cycleValue = hasCycle
    ? formatEstimate(averageCycleMinutes, units)
    : t('analytics.cards.none')

  const cycleNote = hasCycle
    ? t('analytics.cards.cycleNote', {
        median: formatEstimate(medianCycleMinutes ?? averageCycleMinutes, units),
        count: cycleTasks,
      })
    : t('analytics.cards.noCycle')

  return [
    { id: 'open', label: t('analytics.cards.open'), value: String(openTasks) },
    {
      id: 'overdue',
      label: t('analytics.cards.overdue'),
      value: String(overdueTasks),
    },
    {
      id: 'completedThisWeek',
      label: t('analytics.cards.completedThisWeek'),
      value: String(completedThisWeek),
    },
    {
      id: 'cycleTime',
      label: t('analytics.cards.cycleTime'),
      value: cycleValue,
      hint: cycleNote,
    },
    {
      id: 'spent',
      label: t('analytics.cards.spent'),
      value: formatEstimate(spentMinutes, units),
      hint: t('analytics.cards.spentNote'),
    },
  ]
}
