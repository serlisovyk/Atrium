import { useTranslation } from 'react-i18next'
import { Card, LoadError, Skeleton, SkeletonList } from '@atrium/ui'
import { SKELETON_ROWS } from '../../constants'
import { useAnalyticsWorkload } from '../../hooks'
import type { AnalyticsWorkloadProps } from '../../types'
import { AnalyticsWorkloadTable } from '../analytics-workload-table'
import styles from './analytics-workload.module.css'

export function AnalyticsWorkload({ projectKey }: AnalyticsWorkloadProps) {
  const { t } = useTranslation()

  const { workload, isVisible, isPending, isFailed, refetch } =
    useAnalyticsWorkload(projectKey)

  if (!isVisible) return

  return (
    <Card title={t('analytics.workload.title')}>
      <div className={styles.body}>
        {isPending && (
          <SkeletonList
            label={t('analytics.workload.loading')}
            count={SKELETON_ROWS}
          >
            <Skeleton shape="line" />
          </SkeletonList>
        )}
        {isFailed && (
          <LoadError
            message={t('analytics.workload.loadError')}
            retryLabel={t('common.retry')}
            onRetry={refetch}
          />
        )}
        {workload && <AnalyticsWorkloadTable workload={workload} />}
      </div>
    </Card>
  )
}
