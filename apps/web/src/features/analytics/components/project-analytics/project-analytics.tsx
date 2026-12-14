import { useTranslation } from 'react-i18next'
import { LoadError } from '@atrium/ui'
import { useProjectAnalytics } from '../../hooks'
import type { ProjectAnalyticsProps } from '../../types'
import { AnalyticsContent } from '../analytics-content'
import { AnalyticsPeriodSwitch } from '../analytics-period-switch'
import { AnalyticsSkeleton } from '../analytics-skeleton'
import styles from './project-analytics.module.css'

export function ProjectAnalytics({ projectKey }: ProjectAnalyticsProps) {
  const { t } = useTranslation()

  const { weeks, analytics, isPending, isFailed, changeWeeks, refetch } =
    useProjectAnalytics(projectKey)

  return (
    <section aria-label={t('analytics.label')} className={styles.analytics}>
      <AnalyticsPeriodSwitch weeks={weeks} onChange={changeWeeks} />
      {isPending && <AnalyticsSkeleton />}
      {isFailed && (
        <LoadError
          message={t('analytics.loadError')}
          retryLabel={t('common.retry')}
          onRetry={refetch}
        />
      )}
      {analytics && (
        <AnalyticsContent analytics={analytics} projectKey={projectKey} />
      )}
    </section>
  )
}
