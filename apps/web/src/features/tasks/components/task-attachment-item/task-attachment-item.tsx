import { Download, ExternalLink, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ConfirmDialog, ICON_STROKE_WIDTH } from '@atrium/ui'
import { getPersonName } from '@shared/utils/get-person-name'
import { useTaskAttachmentItem } from '../../hooks'
import type { TaskAttachmentItemProps } from '../../types'
import { formatFileSize } from '../../utils'
import { TaskAttachmentPreview } from '../task-attachment-preview'
import { TaskFeedTime } from '../task-feed-time'
import styles from './task-attachment-item.module.css'

export function TaskAttachmentItem(props: TaskAttachmentItemProps) {
  const { attachment, canRemove, onOpen, onBrokenLink } = props
  const { name, size, createdBy, createdAt, url, previewUrl } = attachment

  const { t, i18n } = useTranslation()

  const { isConfirming, isRemoveFailed, startRemove, stopRemove, confirmRemove } =
    useTaskAttachmentItem(props)

  const isPicture = previewUrl !== null
  const LinkIcon = isPicture ? ExternalLink : Download

  const linkLabel = isPicture
    ? t('tasks.attachments.openOriginal', { name })
    : t('tasks.attachments.download', { name })

  return (
    <li className={styles.item}>
      <TaskAttachmentPreview
        attachment={attachment}
        onOpen={onOpen}
        onBrokenLink={onBrokenLink}
      />
      <div className={styles.main}>
        <span className={styles.name} title={name}>
          {name}
        </span>
        <span className={styles.meta}>
          <span>{formatFileSize(size, i18n.language)}</span>
          <span className={styles.author}>{getPersonName(createdBy?.name, t)}</span>
          <TaskFeedTime isoDate={createdAt} />
        </span>
      </div>
      <div className={styles.actions}>
        <Button
          variant="ghost"
          className={styles.action}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={linkLabel}
          title={linkLabel}
        >
          <LinkIcon
            className={styles.icon}
            strokeWidth={ICON_STROKE_WIDTH}
            aria-hidden="true"
          />
        </Button>
        {canRemove && (
          <Button
            variant="ghost"
            className={styles.action}
            aria-label={t('tasks.attachments.remove', { name })}
            onClick={startRemove}
          >
            <Trash2
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
          </Button>
        )}
      </div>
      {isRemoveFailed && (
        <p role="alert" className={styles.error}>
          {t('tasks.attachments.removeError')}
        </p>
      )}
      {isConfirming && (
        <ConfirmDialog
          title={t('tasks.attachments.removeTitle')}
          description={t('tasks.attachments.removeDescription', { name })}
          confirmLabel={t('tasks.attachments.removeConfirm')}
          cancelLabel={t('common.cancel')}
          closeLabel={t('shell.close')}
          isOpen
          onConfirm={confirmRemove}
          onClose={stopRemove}
        />
      )}
    </li>
  )
}
