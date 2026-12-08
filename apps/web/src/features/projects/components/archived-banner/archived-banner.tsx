import { FolderArchive } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import styles from './archived-banner.module.css'

export function ArchivedBanner() {
  const { t } = useTranslation()

  return (
    <p className={styles.banner}>
      <FolderArchive
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      {t('projects.archivedBanner')}
    </p>
  )
}
