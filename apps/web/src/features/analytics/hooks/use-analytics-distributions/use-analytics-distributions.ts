import { useTranslation } from 'react-i18next'
import type { AnalyticsSummary, DistributionItem } from '../../types'

export function useAnalyticsDistributions(tasks: AnalyticsSummary['tasks']) {
  const { t } = useTranslation()

  const categories: DistributionItem[] = tasks.byCategory.map(
    ({ category, count }) => ({
      id: category,
      label: t(`statuses.options.category.${category}`),
      count,
    }),
  )

  const priorities: DistributionItem[] = tasks.byPriority.map(
    ({ priority, count }) => ({
      id: priority,
      label: t(`tasks.options.priority.${priority}`),
      count,
    }),
  )

  return { categories, priorities }
}
