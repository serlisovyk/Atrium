import { ImageOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import styles from './markdown-unavailable-picture.module.css'

export function MarkdownUnavailablePicture() {
  const { t } = useTranslation()

  return (
    <span className={styles.unavailable}>
      <ImageOff
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      {t('markdown.picture.unavailable')}
    </span>
  )
}
