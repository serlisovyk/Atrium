import { Link } from '@tanstack/react-router'
import { House } from 'lucide-react'
import type { MouseEvent, Ref, ToggleEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import { MODULES } from '@features/shell/constants'
import styles from './sidebar.module.css'

interface SidebarProps {
  id: string
  ref?: Ref<HTMLElement>
  onToggle?: (event: ToggleEvent<HTMLElement>) => void
}

export function Sidebar({ id, ref, onToggle }: SidebarProps) {
  const { t } = useTranslation()

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    const isLink =
      event.target instanceof Element && event.target.closest('a') !== null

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
          <Link to="/" activeOptions={{ exact: true }} className={styles.item}>
            <House className={styles.icon} strokeWidth={1.75} aria-hidden="true" />
            <span className={styles.label}>{t('shell.nav.overview')}</span>
          </Link>
        </li>
        {MODULES.map(({ id: moduleId, labelKey, icon: Icon }) => (
          <li key={moduleId} className={styles.soon}>
            <Icon className={styles.icon} strokeWidth={1.75} aria-hidden="true" />
            <span className={styles.label}>{t(labelKey)}</span>
            <Badge>{t('shell.soon')}</Badge>
          </li>
        ))}
      </ul>
    </nav>
  )
}
