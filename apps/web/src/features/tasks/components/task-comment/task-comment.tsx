import { useTranslation } from 'react-i18next'
import { Avatar } from '@atrium/ui'
import { Markdown } from '@shared/markdown'
import { formatDateTime } from '@shared/utils/format-date-time'
import type { TaskCommentProps } from '../../types'
import { TaskFeedTime } from '../task-feed-time'
import styles from './task-comment.module.css'

export function TaskComment({ comment }: TaskCommentProps) {
  const { id, author, body, createdAt, editedAt } = comment

  const { t, i18n } = useTranslation()

  const authorName = author?.name ?? t('tasks.feed.deletedUser')

  return (
    <li className={styles.comment}>
      <Avatar id={author?.id ?? id} name={authorName} />
      <div className={styles.main}>
        <div className={styles.meta}>
          <span className={styles.author}>{authorName}</span>
          <TaskFeedTime isoDate={createdAt} />
          {editedAt && (
            <span
              title={t('tasks.feed.editedAt', {
                date: formatDateTime(editedAt, i18n.language),
              })}
            >
              {t('tasks.feed.edited')}
            </span>
          )}
        </div>
        <Markdown>{body}</Markdown>
      </div>
    </li>
  )
}
