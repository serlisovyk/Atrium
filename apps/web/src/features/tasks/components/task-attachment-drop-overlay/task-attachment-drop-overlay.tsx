import { Upload } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import styles from './task-attachment-drop-overlay.module.css'

export function TaskAttachmentDropOverlay() {
  const { t } = useTranslation()

  return (
    <div className={styles.overlay}>
      <div className={styles.target}>
        <Upload
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
        <span>{t('tasks.attachments.drop')}</span>
      </div>
    </div>
  )
}
