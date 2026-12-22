import { Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Avatar, Button, ConfirmDialog, ICON_STROKE_WIDTH } from '@atrium/ui'
import { Markdown } from '@shared/markdown'
import { formatDateTime } from '@shared/utils/format-date-time'
import { useTaskComment } from '../../hooks'
import type { TaskCommentProps } from '../../types'
import { toCommentAnchor } from '../../utils'
import { EditCommentForm } from '../edit-comment-form'
import { TaskFeedTime } from '../task-feed-time'
import styles from './task-comment.module.css'

export function TaskComment(props: TaskCommentProps) {
  const { comment, isHighlighted, task, projectKey } = props
  const { id, author, body, createdAt, editedAt } = comment

  const { t, i18n } = useTranslation()

  const {
    access,
    isEditing,
    isDeleting,
    isDeleteFailed,
    startEdit,
    stopEdit,
    startDelete,
    stopDelete,
    remove,
  } = useTaskComment(props)

  const authorName = author?.name ?? t('tasks.feed.deletedUser')

  return (
    <li
      id={toCommentAnchor(id)}
      data-row-motion={isHighlighted ? 'new' : undefined}
      className={styles.comment}
    >
      <Avatar id={author?.id ?? id} name={authorName} src={author?.avatarUrl} />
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
          <span className={styles.actions}>
            {access.canEdit && !isEditing && (
              <Button
                variant="ghost"
                className={styles.action}
                aria-label={t('tasks.feed.edit.label')}
                onClick={startEdit}
              >
                <Pencil
                  className={styles.icon}
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
              </Button>
            )}
            {access.canDelete && (
              <Button
                variant="ghost"
                className={styles.action}
                aria-label={t('tasks.feed.delete.label')}
                onClick={startDelete}
              >
                <Trash2
                  className={styles.icon}
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
              </Button>
            )}
          </span>
        </div>
        {!isEditing && <Markdown>{body}</Markdown>}
        {isDeleteFailed && (
          <p role="alert" className={styles.error}>
            {t('tasks.feed.delete.error')}
          </p>
        )}
      </div>
      {isEditing && (
        <div className={styles.editor}>
          <EditCommentForm
            comment={comment}
            task={task}
            projectKey={projectKey}
            onClose={stopEdit}
          />
        </div>
      )}
      {isDeleting && (
        <ConfirmDialog
          title={t('tasks.feed.delete.title')}
          description={t('tasks.feed.delete.description')}
          confirmLabel={t('tasks.feed.delete.confirm')}
          cancelLabel={t('common.cancel')}
          closeLabel={t('shell.close')}
          isOpen
          onConfirm={remove}
          onClose={stopDelete}
        />
      )}
    </li>
  )
}
