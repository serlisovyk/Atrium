import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState, ICON_STROKE_WIDTH, LoadError, SkeletonList } from '@atrium/ui'
import { ShowMoreButton } from '@shared/components/show-more-button'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import { useProjectTrash } from '../../hooks'
import type { ProjectTrashProps } from '../../types'
import { EmptyTrashControl } from '../empty-trash-control'
import { TrashList } from '../trash-list'
import { TrashRowSkeleton } from '../trash-row-skeleton'
import styles from './project-trash.module.css'

export function ProjectTrash({ projectKey }: ProjectTrashProps) {
  const { t } = useTranslation()

  const {
    tasks,
    isPending,
    isFailed,
    isEmpty,
    hasMore,
    isLoadingMore,
    count,
    canClear,
    loadMore,
    refetch,
  } = useProjectTrash(projectKey)

  return (
    <section aria-label={t('trash.label')} className={styles.trash}>
      {canClear && <EmptyTrashControl projectKey={projectKey} count={count} />}
      {isPending && (
        <SkeletonList label={t('trash.loading')} count={SKELETON_LIST_ROWS}>
          <TrashRowSkeleton />
        </SkeletonList>
      )}
      {isFailed && (
        <LoadError
          message={t('trash.loadError')}
          retryLabel={t('common.retry')}
          onRetry={refetch}
        />
      )}
      {isEmpty && (
        <EmptyState
          title={t('trash.empty.title')}
          description={t('trash.empty.description')}
          icon={<Trash2 strokeWidth={ICON_STROKE_WIDTH} />}
        />
      )}
      {tasks && !isEmpty && <TrashList tasks={tasks} projectKey={projectKey} />}
      {hasMore && <ShowMoreButton isLoading={isLoadingMore} onClick={loadMore} />}
    </section>
  )
}
