import { Paperclip } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH, VisuallyHidden } from '@atrium/ui'
import type { TaskAttachmentMarkProps } from '../../types'
import styles from './task-attachment-mark.module.css'

export function TaskAttachmentMark({ count }: TaskAttachmentMarkProps) {
  const { t } = useTranslation()

  const label = t('tasks.attachments.count', { count })

  return (
    <span className={styles.mark} title={label}>
      <Paperclip
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      <span aria-hidden="true">{count}</span>
      <VisuallyHidden>{label}</VisuallyHidden>
    </span>
  )
}
