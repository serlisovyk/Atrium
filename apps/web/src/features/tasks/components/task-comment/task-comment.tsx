import { Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ConfirmDialog, ICON_STROKE_WIDTH } from '@atrium/ui'
import { PersonAvatar } from '@shared/components/person-avatar'
import { Markdown } from '@shared/markdown'
import { formatDateTime } from '@shared/utils/format-date-time'
import { getPersonName } from '@shared/utils/get-person-name'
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

  const authorName = getPersonName(author?.name, t)

  return (
    <li
      id={toCommentAnchor(id)}
      data-row-motion={isHighlighted ? 'new' : undefined}
      className={styles.comment}
    >
      <PersonAvatar person={author} />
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
