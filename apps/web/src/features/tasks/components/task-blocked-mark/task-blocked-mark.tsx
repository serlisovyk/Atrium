import { Lock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH, Tooltip, VisuallyHidden } from '@atrium/ui'
import styles from './task-blocked-mark.module.css'

export function TaskBlockedMark() {
  const { t } = useTranslation()

  return (
    <Tooltip label={t('tasks.blocked.hint')} placement="bottom">
      <span className={styles.mark}>
        <Lock
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
        <span className={styles.label}>{t('tasks.blocked.label')}</span>
        <VisuallyHidden>{t('tasks.blocked.hint')}</VisuallyHidden>
      </span>
    </Tooltip>
  )
}
