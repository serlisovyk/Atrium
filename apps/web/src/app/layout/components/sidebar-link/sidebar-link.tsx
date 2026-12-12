import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH, Tooltip } from '@atrium/ui'
import { ShortcutKeys } from '@features/shortcuts'
import type { SidebarLinkProps } from '@app/types'
import styles from './sidebar-link.module.css'

export function SidebarLink(props: SidebarLinkProps) {
  const {
    to,
    slug,
    labelKey,
    icon: Icon,
    shortcutId,
    action,
    isCollapsed,
    isExact = false,
  } = props

  const { t } = useTranslation()

  const hasShortcut = shortcutId !== undefined

  const keys = hasShortcut && <ShortcutKeys id={shortcutId} />

  return (
    <li className={styles.row}>
      <Tooltip
        label={isCollapsed ? t(labelKey) : keys}
        hint={isCollapsed && keys}
        isDisabled={!isCollapsed && !hasShortcut}
      >
        <Link
          to={to}
          params={{ slug }}
          activeOptions={{ exact: isExact }}
          className={styles.item}
          data-collapsed={isCollapsed}
        >
          <Icon
            className={styles.icon}
            strokeWidth={ICON_STROKE_WIDTH}
            aria-hidden="true"
          />
          <span className={styles.label} data-collapsed={isCollapsed}>
            {t(labelKey)}
          </span>
        </Link>
      </Tooltip>
      {action}
    </li>
  )
}
