import { useTranslation } from 'react-i18next'
import { Button, EmptyState, LoadError, Skeleton, SkeletonList } from '@atrium/ui'
import { Pager } from '@shared/components/pager'
import { useMediaQuery } from '@shared/hooks'
import { TABLE_QUERY, TASK_LIST_SKELETON_ROWS } from '../../constants'
import { useScrollToList, useTaskList } from '../../hooks'
import type { TaskListProps } from '../../types'
import { TaskCards } from '../task-cards'
import { TaskListFilters } from '../task-list-filters'
import { TaskTable } from '../task-table'
import styles from './task-list.module.css'

export function TaskList({ projectKey, hasSprints }: TaskListProps) {
  const { t } = useTranslation()

  const isTable = useMediaQuery(TABLE_QUERY)

  const {
    rows,
    total,
    page,
    pageCount,
    isFiltered,
    isPending,
    isFailed,
    isSettled,
    changePage,
    reset,
    refetch,
  } = useTaskList(projectKey, hasSprints)

  const { listRef, scrollWhenSettled } = useScrollToList(page, isSettled)

  const handlePageChange = (nextPage: number) => {
    changePage(nextPage)
    scrollWhenSettled()
  }

  const isEmpty = !isPending && !isFailed && total === 0

  return (
    <section aria-label={t('taskList.label')} className={styles.list}>
      <TaskListFilters projectKey={projectKey} hasSprints={hasSprints} />
      {isPending && (
        <SkeletonList label={t('tasks.loading')} count={TASK_LIST_SKELETON_ROWS}>
          <Skeleton shape="block" />
        </SkeletonList>
      )}
      {isFailed && (
        <LoadError
          message={t('tasks.loadError')}
          retryLabel={t('common.retry')}
          onRetry={refetch}
        />
      )}
      {isEmpty && !isFiltered && <EmptyState title={t('taskList.empty.title')} />}
      {isEmpty && isFiltered && (
        <EmptyState
          title={t('common.filters.notFound.title')}
          description={t('common.filters.notFound.description')}
          action={
            <Button type="button" variant="secondary" onClick={reset}>
              {t('common.filters.reset')}
            </Button>
          }
        />
      )}
      {total > 0 && (
        <p className={styles.total} aria-live="polite">
          {t('taskList.found', { total })}
        </p>
      )}
      {total > 0 && (
        <div ref={listRef}>
          {isTable ? (
            <TaskTable rows={rows} projectKey={projectKey} hasSprints={hasSprints} />
          ) : (
            <TaskCards rows={rows} projectKey={projectKey} />
          )}
        </div>
      )}
      <Pager page={page} pageCount={pageCount} onPageChange={handlePageChange} />
    </section>
  )
}
