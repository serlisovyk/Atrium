import { useTranslation } from 'react-i18next'
import { useAnalyticsDistributions } from '../../hooks'
import type { AnalyticsDistributionsProps } from '../../types'
import { AnalyticsDistribution } from '../analytics-distribution'
import styles from './analytics-distributions.module.css'

export function AnalyticsDistributions({ tasks }: AnalyticsDistributionsProps) {
  const { t } = useTranslation()

  const { categories, priorities } = useAnalyticsDistributions(tasks)

  return (
    <div className={styles.distributions}>
      <AnalyticsDistribution
        title={t('analytics.distribution.status')}
        items={categories}
        total={tasks.total}
      />
      <AnalyticsDistribution
        title={t('analytics.distribution.priority')}
        items={priorities}
        total={tasks.total}
      />
    </div>
  )
}
