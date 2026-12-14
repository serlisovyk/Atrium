import { useTranslation } from 'react-i18next'
import { BarChart, Card } from '@atrium/ui'
import type { AnalyticsThroughputProps } from '../../types'
import { toThroughputChart } from '../../utils'
import styles from './analytics-throughput.module.css'

export function AnalyticsThroughput({ throughput }: AnalyticsThroughputProps) {
  const { t, i18n } = useTranslation()

  const { labels, values } = toThroughputChart(throughput, i18n.language)

  const title = t('analytics.throughput.title')

  return (
    <Card title={title}>
      <div className={styles.chart}>
        <BarChart
          label={title}
          labels={labels}
          series={[
            { name: t('analytics.throughput.series'), values, tone: 'primary' },
          ]}
          xAxisLabel={t('analytics.throughput.xAxis')}
          yAxisLabel={t('analytics.throughput.yAxis')}
        />
      </div>
    </Card>
  )
}
