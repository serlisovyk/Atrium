import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LoadError } from '@atrium/ui'
import { useTaskAttachments } from '../../hooks'
import type { TaskAttachmentsProps } from '../../types'
import { TaskAttachmentItem } from '../task-attachment-item'
import { TaskAttachmentsSkeleton } from '../task-attachments-skeleton'
import styles from './task-attachments.module.css'

export function TaskAttachments(props: TaskAttachmentsProps) {
  const { task, projectKey } = props

  const { t } = useTranslation()

  const headingId = useId()

  const { headingRef, rows, isPending, isFailed, isEmpty, reload, focusHeading } =
    useTaskAttachments(props)

  return (
    <section aria-labelledby={headingId} className={styles.attachments}>
      <h3 ref={headingRef} id={headingId} tabIndex={-1} className={styles.title}>
        {t('tasks.attachments.title')}
      </h3>
      {isFailed && (
        <LoadError
          message={t('tasks.attachments.loadError')}
          retryLabel={t('common.retry')}
          onRetry={reload}
        />
      )}
      {isPending && <TaskAttachmentsSkeleton />}
      {isEmpty && <p className={styles.empty}>{t('tasks.attachments.empty')}</p>}
      {rows.length > 0 && (
        <ul aria-label={t('tasks.attachments.list')} className={styles.list}>
          {rows.map(({ attachment, canRemove }) => (
            <TaskAttachmentItem
              key={attachment.id}
              attachment={attachment}
              task={task}
              projectKey={projectKey}
              canRemove={canRemove}
              onRemoved={focusHeading}
              onBrokenLink={reload}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
