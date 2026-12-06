import { useTranslation } from 'react-i18next'
import { Badge, ICON_STROKE_WIDTH, Tooltip } from '@atrium/ui'
import type { SidebarSoonItemProps } from '@app/types'
import styles from './sidebar-soon-item.module.css'

export function SidebarSoonItem(props: SidebarSoonItemProps) {
  const { labelKey, icon: Icon, isCollapsed } = props

  const { t } = useTranslation()

  return (
    <li>
      <Tooltip label={t(labelKey)} isDisabled={!isCollapsed}>
        <div className={styles.soon} data-collapsed={isCollapsed}>
          <Icon
            className={styles.icon}
            strokeWidth={ICON_STROKE_WIDTH}
            aria-hidden="true"
          />
          <span className={styles.label} data-collapsed={isCollapsed}>
            {t(labelKey)}
          </span>
          <span className={styles.badge} data-collapsed={isCollapsed}>
            <Badge>{t('shell.soon')}</Badge>
          </span>
        </div>
      </Tooltip>
    </li>
  )
}
