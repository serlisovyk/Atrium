import { useTranslation } from 'react-i18next'
import { Card, LoadError, SkeletonList } from '@atrium/ui'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import { useProjectStatuses } from '../../hooks'
import { CreateStatusControl } from '../create-status-control'
import { StatusList } from '../status-list'
import { StatusRowSkeleton } from '../status-row-skeleton'

export function ProjectStatusesSection() {
  const { t } = useTranslation()

  const { statuses, isArchived, isPending, isFailed, refetch } = useProjectStatuses()

  return (
    <Card title={t('statuses.title')}>
      {isArchived && <p>{t('statuses.archived')}</p>}
      {!isArchived && <CreateStatusControl />}
      {isPending && (
        <SkeletonList label={t('statuses.loading')} count={SKELETON_LIST_ROWS}>
          <StatusRowSkeleton />
        </SkeletonList>
      )}
      {isFailed && (
        <LoadError
          message={t('statuses.loadError')}
          retryLabel={t('common.retry')}
          onRetry={refetch}
        />
      )}
      {!isPending && !isFailed && (
        <StatusList statuses={statuses} isReadOnly={isArchived} />
      )}
    </Card>
  )
}
