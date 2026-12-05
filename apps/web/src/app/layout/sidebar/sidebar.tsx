import { Link } from '@tanstack/react-router'
import { House } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge, ICON_STROKE_WIDTH } from '@atrium/ui'
import type { SidebarProps } from '@app/types'
import { ROUTES } from '@shared/config'
import { MODULES } from '@shared/constants'
import { LINK_SELECTOR } from '../constants'
import styles from './sidebar.module.css'

export function Sidebar({ id, slug, ref, onToggle }: SidebarProps) {
  const { t } = useTranslation()

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    const isLink =
      event.target instanceof Element && event.target.closest(LINK_SELECTOR) !== null

    if (isLink) event.currentTarget.hidePopover()
  }

  return (
    <nav
      ref={ref}
      id={id}
      popover="auto"
      className={styles.sidebar}
      onToggle={onToggle}
      onClick={handleClick}
    >
      <ul className={styles.list}>
        <li>
          <Link
            to={ROUTES.WORKSPACE}
            params={{ slug }}
            activeOptions={{ exact: true }}
            className={styles.item}
          >
            <House
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
            <span className={styles.label}>{t('shell.nav.overview')}</span>
          </Link>
        </li>
        {MODULES.map(({ id: moduleId, labelKey, icon: Icon }) => (
          <li key={moduleId} className={styles.soon}>
            <Icon
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
            <span className={styles.label}>{t(labelKey)}</span>
            <Badge>{t('shell.soon')}</Badge>
          </li>
        ))}
      </ul>
    </nav>
  )
}
