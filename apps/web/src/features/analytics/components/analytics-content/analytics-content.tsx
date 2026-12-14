import { useTranslation } from 'react-i18next'
import { EmptyState } from '@atrium/ui'
import type { AnalyticsContentProps } from '../../types'
import { AnalyticsCards } from '../analytics-cards'
import { AnalyticsDistributions } from '../analytics-distributions'
import { AnalyticsSprints } from '../analytics-sprints'
import { AnalyticsThroughput } from '../analytics-throughput'
import { AnalyticsWorkload } from '../analytics-workload'

export function AnalyticsContent({ analytics, projectKey }: AnalyticsContentProps) {
  const { t } = useTranslation()

  const { tasks, throughput, sprints, period } = analytics

  if (tasks.total === 0) {
    return (
      <EmptyState
        title={t('analytics.empty.title')}
        description={t('analytics.empty.description')}
      />
    )
  }

  return (
    <>
      <AnalyticsCards analytics={analytics} />
      <AnalyticsDistributions tasks={tasks} />
      <AnalyticsThroughput throughput={throughput} />
      {sprints && (
        <AnalyticsSprints
          projectKey={projectKey}
          sprints={sprints}
          today={period.to}
        />
      )}
      <AnalyticsWorkload projectKey={projectKey} />
    </>
  )
}
