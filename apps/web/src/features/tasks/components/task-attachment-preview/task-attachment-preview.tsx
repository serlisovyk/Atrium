import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import { ATTACHMENT_ICONS } from '../../constants'
import type { AttachmentPreviewProps } from '../../types'
import { getAttachmentKind } from '../../utils'
import styles from './task-attachment-preview.module.css'

export function TaskAttachmentPreview(props: AttachmentPreviewProps) {
  const { attachment, onOpen, onBrokenLink } = props
  const { id, name, mime, previewUrl } = attachment

  const { t } = useTranslation()

  const [brokenUrl, setBrokenUrl] = useState<string>()

  const Icon = ATTACHMENT_ICONS[getAttachmentKind(mime)]

  const isShown = previewUrl !== brokenUrl

  const handleError = () => {
    setBrokenUrl(previewUrl ?? undefined)
    onBrokenLink()
  }

  if (previewUrl === null) {
    return (
      <span className={styles.frame}>
        <Icon
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      </span>
    )
  }

  return (
    <button
      type="button"
      className={styles.frame}
      aria-label={t('tasks.attachments.open', { name })}
      onClick={() => onOpen(id)}
    >
      {isShown ? (
        <img
          className={styles.image}
          src={previewUrl}
          alt={name}
          loading="lazy"
          draggable={false}
          onError={handleError}
        />
      ) : (
        <Icon
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      )}
    </button>
  )
}
