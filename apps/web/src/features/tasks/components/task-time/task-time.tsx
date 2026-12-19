import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LoadError, Skeleton, SkeletonList } from '@atrium/ui'
import { ShowMoreButton } from '@shared/components/show-more-button'
import { TASK_TIME_SKELETON_ROWS } from '../../constants'
import { useTaskTime } from '../../hooks'
import type { TaskTimeProps } from '../../types'
import { TaskTimeSummary } from '../task-time-summary'
import { TaskTimerButton } from '../task-timer-button'
import { TimeEntryForm } from '../time-entry-form'
import { TimeEntryRow } from '../time-entry-row'
import styles from './task-time.module.css'

export function TaskTime(props: TaskTimeProps) {
  const { task, projectKey, isArchived } = props

  const { t } = useTranslation()

  const headingId = useId()

  const {
    entries,
    hasMore,
    isLoadingMore,
    canLog,
    isPending,
    isFailed,
    loadMore,
    retry,
  } = useTaskTime(props)

  const isEmpty = entries?.length === 0

  return (
    <section aria-labelledby={headingId} className={styles.time}>
      <div className={styles.heading}>
        <h3 id={headingId} className={styles.title}>
          {t('tasks.time.title')}
        </h3>
        <TaskTimerButton
          task={task}
          projectKey={projectKey}
          isArchived={isArchived}
        />
      </div>
      <TaskTimeSummary task={task} />
      {isFailed && (
        <LoadError
          message={t('tasks.time.loadError')}
          retryLabel={t('common.retry')}
          onRetry={retry}
        />
      )}
      {isPending && (
        <SkeletonList
          label={t('tasks.time.loading')}
          count={TASK_TIME_SKELETON_ROWS}
        >
          <Skeleton shape="block" />
        </SkeletonList>
      )}
      {isEmpty && <p className={styles.empty}>{t('tasks.time.empty')}</p>}
      {entries && entries.length > 0 && (
        <ul aria-label={t('tasks.time.list')} className={styles.list}>
          {entries.map((entry) => (
            <TimeEntryRow
              key={entry.id}
              entry={entry}
              task={task}
              projectKey={projectKey}
              isArchived={isArchived}
            />
          ))}
        </ul>
      )}
      {hasMore && <ShowMoreButton isLoading={isLoadingMore} onClick={loadMore} />}
      {canLog && <TimeEntryForm task={task} projectKey={projectKey} />}
    </section>
  )
}
