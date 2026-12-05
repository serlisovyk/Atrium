import { useTranslation } from 'react-i18next'
import { Badge, ICON_STROKE_WIDTH } from '@atrium/ui'
import type { SidebarSoonItemProps } from '@app/types'
import styles from './sidebar-soon-item.module.css'

export function SidebarSoonItem({ labelKey, icon: Icon }: SidebarSoonItemProps) {
  const { t } = useTranslation()

  return (
    <li className={styles.soon}>
      <Icon
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      <span className={styles.label}>{t(labelKey)}</span>
      <Badge>{t('shell.soon')}</Badge>
    </li>
  )
}
