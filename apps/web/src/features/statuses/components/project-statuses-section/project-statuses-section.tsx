import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LoadError, SkeletonList } from '@atrium/ui'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import { useProjectStatuses } from '../../hooks'
import { CreateStatusControl } from '../create-status-control'
import { StatusList } from '../status-list'
import { StatusRowSkeleton } from '../status-row-skeleton'
import styles from './project-statuses-section.module.css'

export function ProjectStatusesSection() {
  const { t } = useTranslation()

  const headingId = useId()

  const { statuses, isArchived, isPending, isFailed, refetch } = useProjectStatuses()

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('statuses.title')}
      </h2>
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
    </section>
  )
}
