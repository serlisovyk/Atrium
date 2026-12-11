import { useTranslation } from 'react-i18next'
import { EmptyState, LoadError, Skeleton, SkeletonList } from '@atrium/ui'
import { Pager } from '@shared/components/pager'
import { useMediaQuery } from '@shared/hooks'
import { TABLE_QUERY, TASK_LIST_SKELETON_ROWS } from '../../constants'
import { useTaskList } from '../../hooks'
import type { TaskListProps } from '../../types'
import { TaskCards } from '../task-cards'
import { TaskTable } from '../task-table'
import styles from './task-list.module.css'

export function TaskList({ projectKey }: TaskListProps) {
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
    changePage,
    refetch,
  } = useTaskList(projectKey)

  const isEmpty = !isPending && !isFailed && total === 0

  return (
    <section aria-label={t('taskList.label')} className={styles.list}>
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
          title={t('taskList.notFound.title')}
          description={t('taskList.notFound.description')}
        />
      )}
      {total > 0 && (
        <p className={styles.total} aria-live="polite">
          {t('taskList.found', { total })}
        </p>
      )}
      {total > 0 && isTable && <TaskTable rows={rows} projectKey={projectKey} />}
      {total > 0 && !isTable && <TaskCards rows={rows} projectKey={projectKey} />}
      <Pager page={page} pageCount={pageCount} onPageChange={changePage} />
    </section>
  )
}
