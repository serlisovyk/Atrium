import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LoadError, SkeletonList } from '@atrium/ui'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import { useProjectLabels } from '../../hooks'
import { CreateLabelControl } from '../create-label-control'
import { LabelList } from '../label-list'
import { LabelRowSkeleton } from '../label-row-skeleton'
import styles from './project-labels-section.module.css'

export function ProjectLabelsSection() {
  const { t } = useTranslation()

  const headingId = useId()

  const { labels, isArchived, isPending, isFailed, refetch } = useProjectLabels()

  const isEmpty = !isPending && !isFailed && labels.length === 0

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('labels.title')}
      </h2>
      {isArchived && <p>{t('labels.archived')}</p>}
      {!isArchived && <CreateLabelControl />}
      {isPending && (
        <SkeletonList label={t('labels.loading')} count={SKELETON_LIST_ROWS}>
          <LabelRowSkeleton />
        </SkeletonList>
      )}
      {isFailed && (
        <LoadError
          message={t('labels.loadError')}
          retryLabel={t('common.retry')}
          onRetry={refetch}
        />
      )}
      {isEmpty && <p>{t('labels.empty')}</p>}
      {!isPending && !isFailed && !isEmpty && (
        <LabelList labels={labels} isReadOnly={isArchived} />
      )}
    </section>
  )
}
