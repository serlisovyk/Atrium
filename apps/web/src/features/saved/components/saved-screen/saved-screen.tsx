import { Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState, ICON_STROKE_WIDTH, LoadError, SkeletonList } from '@atrium/ui'
import { ShowMoreButton } from '@shared/components/show-more-button'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import { useSavedGroups } from '../../hooks'
import { SavedGroup } from '../saved-group'
import { SavedItemSkeleton } from '../saved-item-skeleton'
import { SavedProjectItem } from '../saved-project-item'
import { SavedTaskItem } from '../saved-task-item'

export function SavedScreen() {
  const { t } = useTranslation()

  const {
    tasks,
    projects,
    isEmpty,
    hasMore,
    isLoadingMore,
    isPending,
    isFailed,
    loadMore,
    refetch,
  } = useSavedGroups()

  return (
    <>
      {isPending && (
        <SkeletonList label={t('saved.loading')} count={SKELETON_LIST_ROWS}>
          <SavedItemSkeleton />
        </SkeletonList>
      )}
      {isFailed && (
        <LoadError
          message={t('saved.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      )}
      {isEmpty && (
        <EmptyState
          title={t('saved.empty.title')}
          description={t('saved.empty.description')}
          icon={<Star strokeWidth={ICON_STROKE_WIDTH} />}
        />
      )}
      {tasks.length > 0 && (
        <SavedGroup title={t('saved.groups.tasks')}>
          {tasks.map((item) => (
            <SavedTaskItem key={item.id} item={item} />
          ))}
        </SavedGroup>
      )}
      {projects.length > 0 && (
        <SavedGroup title={t('saved.groups.projects')}>
          {projects.map((item) => (
            <SavedProjectItem key={item.id} item={item} />
          ))}
        </SavedGroup>
      )}
      {hasMore && <ShowMoreButton isLoading={isLoadingMore} onClick={loadMore} />}
    </>
  )
}
