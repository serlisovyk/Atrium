import { useTranslation } from 'react-i18next'
import { LoadError, SkeletonList } from '@atrium/ui'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import { useAdminJobRuns } from '../../hooks'
import { useAdminJobsQuery } from '../../queries'
import { AdminJobItemSkeleton } from '../admin-job-item-skeleton'
import { AdminJobsList } from '../admin-jobs-list'

export function AdminJobsScreen() {
  const { t } = useTranslation()

  const { runs, watch } = useAdminJobRuns()

  const { jobs, isPending, isError, refetch } = useAdminJobsQuery(runs)

  return (
    <>
      {isPending && (
        <SkeletonList label={t('admin.jobs.loading')} count={SKELETON_LIST_ROWS}>
          <AdminJobItemSkeleton />
        </SkeletonList>
      )}
      {jobs?.length === 0 && <p>{t('admin.jobs.empty')}</p>}
      {jobs && jobs.length > 0 && (
        <AdminJobsList
          jobs={jobs}
          runs={runs}
          onQueued={watch}
          onRefresh={() => void refetch()}
        />
      )}
      {isError && !jobs && (
        <LoadError
          message={t('admin.jobs.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      )}
    </>
  )
}
