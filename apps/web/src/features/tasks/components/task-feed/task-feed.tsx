import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, LoadError, Skeleton, SkeletonList, Spinner } from '@atrium/ui'
import { MentionDirectoryContext, MentionSourceContext } from '@shared/mentions'
import { TASK_FEED_SKELETON_ROWS } from '../../constants'
import { useMentionDirectory, useMentionSource, useTaskFeed } from '../../hooks'
import type { TaskFeedProps } from '../../types'
import { CommentForm } from '../comment-form'
import { TaskFeedEntry } from '../task-feed-entry'
import styles from './task-feed.module.css'

export function TaskFeed(props: TaskFeedProps) {
  const { task, projectKey, isArchived } = props

  const { t } = useTranslation()

  const headingId = useId()

  const {
    items,
    highlightedId,
    hasOlder,
    isFetchingOlder,
    isPending,
    isFailed,
    loadOlder,
    retry,
  } = useTaskFeed(props)

  const mentionDirectory = useMentionDirectory()

  const mentionSource = useMentionSource(projectKey)

  const isEmpty = items?.length === 0

  return (
    <MentionDirectoryContext value={mentionDirectory}>
      <MentionSourceContext value={mentionSource}>
        <section aria-labelledby={headingId} className={styles.feed}>
          <h3 id={headingId} className={styles.title}>
            {t('tasks.feed.title')}
          </h3>
          {isFailed && (
            <LoadError
              message={t('tasks.feed.loadError')}
              retryLabel={t('common.retry')}
              onRetry={retry}
            />
          )}
          {isPending && (
            <SkeletonList
              label={t('tasks.feed.loading')}
              count={TASK_FEED_SKELETON_ROWS}
            >
              <Skeleton shape="block" />
            </SkeletonList>
          )}
          {isEmpty && <p className={styles.empty}>{t('tasks.feed.empty')}</p>}
          {hasOlder && (
            <Button
              variant="secondary"
              disabled={isFetchingOlder}
              onClick={loadOlder}
            >
              {isFetchingOlder && <Spinner label={t('forms.pending')} />}
              {t('tasks.feed.showOlder')}
            </Button>
          )}
          {items && items.length > 0 && (
            <ol aria-label={t('tasks.feed.list')} className={styles.list}>
              {items.map((item) => (
                <TaskFeedEntry
                  key={item.id}
                  item={item}
                  isHighlighted={item.id === highlightedId}
                  task={task}
                  projectKey={projectKey}
                  isArchived={isArchived}
                />
              ))}
            </ol>
          )}
          {!isArchived && <CommentForm task={task} projectKey={projectKey} />}
        </section>
      </MentionSourceContext>
    </MentionDirectoryContext>
  )
}
