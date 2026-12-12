import { useTranslation } from 'react-i18next'
import type { ChartSeries } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { VELOCITY_AVERAGE_SPRINTS } from '../../constants'
import { useVelocityQuery } from '../../queries'
import { getVelocityAverage } from '../../utils'

export function useVelocityChart(projectKey: string) {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { sprints, isPending, isError, refetch } = useVelocityQuery(slug, projectKey)

  const velocity = sprints ?? []

  const series: ChartSeries[] = [
    {
      name: t('sprints.velocity.atStart'),
      values: velocity.map(({ startPoints }) => startPoints),
      tone: 'primary',
    },
    {
      name: t('sprints.velocity.completed'),
      values: velocity.map(({ completedPoints }) => completedPoints),
      tone: 'secondary',
    },
  ]

  const average = getVelocityAverage(velocity)

  const reference =
    average === null
      ? undefined
      : {
          name: t('sprints.velocity.average', { count: VELOCITY_AVERAGE_SPRINTS }),
          value: average,
        }

  return {
    sprints: velocity,
    labels: velocity.map(({ name }) => name),
    series,
    reference,
    isEmpty: sprints?.length === 0,
    isPending,
    isFailed: isError,
    refetch: () => {
      void refetch()
    },
  }
}
