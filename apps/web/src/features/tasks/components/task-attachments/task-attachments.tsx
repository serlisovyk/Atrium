import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LoadError, VisuallyHidden } from '@atrium/ui'
import { useTaskAttachments } from '../../hooks'
import type { TaskAttachmentsProps } from '../../types'
import { TaskAttachmentAdd } from '../task-attachment-add'
import { TaskAttachmentDropOverlay } from '../task-attachment-drop-overlay'
import { TaskAttachmentItem } from '../task-attachment-item'
import { TaskAttachmentUpload } from '../task-attachment-upload'
import { TaskAttachmentViewer } from '../task-attachment-viewer'
import { TaskAttachmentsSkeleton } from '../task-attachments-skeleton'
import styles from './task-attachments.module.css'

export function TaskAttachments(props: TaskAttachmentsProps) {
  const { task, projectKey } = props

  const { t } = useTranslation()

  const headingId = useId()

  const {
    headingRef,
    rows,
    uploads,
    uploadingCount,
    canAdd,
    isDragging,
    isPending,
    isFailed,
    isEmpty,
    reload,
    refetch,
    focusHeading,
    addFiles,
    removeUpload,
    viewer,
  } = useTaskAttachments(props)

  const { openedPicture } = viewer

  const uploadingText =
    uploadingCount > 0
      ? t('tasks.attachments.uploadingCount', { number: uploadingCount })
      : ''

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
              onOpen={viewer.openPicture}
              onBrokenLink={reload}
            />
          ))}
        </ul>
      )}
      {uploads.length > 0 && (
        <ul aria-label={t('tasks.attachments.uploads')} className={styles.list}>
          {uploads.map((upload) => (
            <TaskAttachmentUpload
              key={upload.id}
              upload={upload}
              onCancel={removeUpload}
            />
          ))}
        </ul>
      )}
      <VisuallyHidden>
        <span role="status">{uploadingText}</span>
      </VisuallyHidden>
      {canAdd && <TaskAttachmentAdd onFiles={addFiles} />}
      {isDragging && <TaskAttachmentDropOverlay />}
      {openedPicture && (
        <TaskAttachmentViewer
          picture={openedPicture}
          position={viewer.position}
          count={viewer.count}
          onStep={viewer.showByStep}
          onClose={viewer.closePicture}
          onRefetch={refetch}
        />
      )}
    </section>
  )
}
