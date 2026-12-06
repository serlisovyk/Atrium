import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH, Tooltip } from '@atrium/ui'
import { ShortcutKeys } from '@app/shortcuts'
import type { SidebarLinkProps } from '@app/types'
import styles from './sidebar-link.module.css'

export function SidebarLink(props: SidebarLinkProps) {
  const {
    to,
    slug,
    labelKey,
    icon: Icon,
    shortcutId,
    isCollapsed,
    isExact = false,
  } = props

  const { t } = useTranslation()

  const hasShortcut = shortcutId !== undefined

  return (
    <li>
      <Tooltip
        label={t(labelKey)}
        hint={hasShortcut && <ShortcutKeys id={shortcutId} />}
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
    </li>
  )
}
