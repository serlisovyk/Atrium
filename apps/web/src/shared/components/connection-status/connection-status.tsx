import { WifiOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import { useIsOffline } from '@shared/realtime'
import styles from './connection-status.module.css'

export function ConnectionStatus() {
  const { t } = useTranslation()

  const isOffline = useIsOffline()

  if (!isOffline) return null

  return (
    <span className={styles.status} role="status">
      <WifiOff
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      <span className={styles.text}>{t('shell.offline')}</span>
    </span>
  )
}
