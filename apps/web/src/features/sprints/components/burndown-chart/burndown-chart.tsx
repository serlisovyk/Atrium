import { useTranslation } from 'react-i18next'
import { LineChart, LoadError, Skeleton, VisuallyHidden } from '@atrium/ui'
import { useBurndownChart } from '../../hooks'
import type { BurndownChartProps } from '../../types'
import styles from './burndown-chart.module.css'

export function BurndownChart(props: BurndownChartProps) {
  const { projectKey, sprintId, sprintName, today } = props

  const { t } = useTranslation()

  const { labels, series, marker, isEmpty, isPending, isFailed, refetch } =
    useBurndownChart(projectKey, sprintId, today)

  if (isPending) {
    return (
      <div aria-busy="true">
        <VisuallyHidden>{t('sprints.burndown.loading')}</VisuallyHidden>
        <Skeleton shape="block" />
      </div>
    )
  }

  if (isFailed) {
    return (
      <LoadError
        message={t('sprints.burndown.loadError')}
        retryLabel={t('common.retry')}
        onRetry={refetch}
      />
    )
  }

  if (isEmpty) return <p className={styles.empty}>{t('sprints.burndown.empty')}</p>

  return (
    <LineChart
      label={t('sprints.burndown.label', { name: sprintName })}
      labels={labels}
      series={series}
      xAxisLabel={t('sprints.burndown.xAxis')}
      yAxisLabel={t('sprints.burndown.yAxis')}
      marker={marker}
    />
  )
}
