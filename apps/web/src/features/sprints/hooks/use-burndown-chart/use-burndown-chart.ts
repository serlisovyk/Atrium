import { useTranslation } from 'react-i18next'
import type { ChartSeries } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { useBurndownQuery } from '../../queries'
import { toBurndownChart } from '../../utils'

export function useBurndownChart(
  projectKey: string,
  sprintId: string,
  today: string | null,
) {
  const { t, i18n } = useTranslation()

  const { slug } = useWorkspace()

  const { burndown, isPending, isError, refetch } = useBurndownQuery(
    slug,
    projectKey,
    sprintId,
  )

  const days = burndown?.days ?? []

  const { labels, remaining, scope, ideal, todayIndex } = toBurndownChart(
    days,
    today,
    i18n.language,
  )

  const series: ChartSeries[] = [
    { name: t('sprints.burndown.remaining'), values: remaining, tone: 'primary' },
    { name: t('sprints.burndown.scope'), values: scope, tone: 'secondary' },
    {
      name: t('sprints.burndown.ideal'),
      values: ideal,
      tone: 'muted',
      isDashed: true,
    },
  ]

  const marker =
    todayIndex === null
      ? undefined
      : { index: todayIndex, label: t('sprints.burndown.today') }

  return {
    labels,
    series,
    marker,
    isEmpty: burndown !== undefined && days.length === 0,
    isPending,
    isFailed: isError,
    refetch: () => {
      void refetch()
    },
  }
}
