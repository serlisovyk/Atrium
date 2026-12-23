import { useState } from 'react'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import { ATTACHMENT_ICONS } from '../../constants'
import type { AttachmentPreviewProps } from '../../types'
import { getAttachmentKind } from '../../utils'
import styles from './task-attachment-preview.module.css'

export function TaskAttachmentPreview(props: AttachmentPreviewProps) {
  const { attachment, onBrokenLink } = props
  const { name, mime, previewUrl } = attachment

  const [brokenUrl, setBrokenUrl] = useState<string>()

  const Icon = ATTACHMENT_ICONS[getAttachmentKind(mime)]

  const isShown = previewUrl !== null && previewUrl !== brokenUrl

  const handleError = () => {
    setBrokenUrl(previewUrl ?? undefined)
    onBrokenLink()
  }

  return (
    <span className={styles.frame}>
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
    </span>
  )
}
