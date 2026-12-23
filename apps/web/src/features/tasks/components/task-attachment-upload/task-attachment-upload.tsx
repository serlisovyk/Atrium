import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import { UPLOAD_PROGRESS_MAX } from '@shared/upload'
import type { TaskAttachmentUploadProps } from '../../types'
import { getAttachmentErrorText } from '../../utils'
import styles from './task-attachment-upload.module.css'

export function TaskAttachmentUpload(props: TaskAttachmentUploadProps) {
  const { upload, onCancel } = props
  const { id, name, progress, isStarted, error } = upload

  const { t } = useTranslation()

  const isFailed = error !== undefined
  const isWaiting = !isFailed && !isStarted

  const actionLabel = isFailed
    ? t('tasks.attachments.dismiss', { name })
    : t('tasks.attachments.cancel', { name })

  return (
    <li className={styles.upload}>
      <span className={styles.name} title={name}>
        {name}
      </span>
      <Button
        variant="ghost"
        className={styles.action}
        aria-label={actionLabel}
        onClick={() => onCancel(id)}
      >
        <X
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      </Button>
      {isFailed ? (
        <p role="alert" className={styles.error}>
          {getAttachmentErrorText(error, t)}
        </p>
      ) : (
        <progress
          className={styles.progress}
          max={UPLOAD_PROGRESS_MAX}
          value={progress}
          aria-label={t('tasks.attachments.uploading', { name })}
        />
      )}
      {isWaiting && (
        <span className={styles.waiting}>{t('tasks.attachments.waiting')}</span>
      )}
    </li>
  )
}
