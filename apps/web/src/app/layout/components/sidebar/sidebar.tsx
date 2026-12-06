import { House, ScrollText, Settings, Users } from 'lucide-react'
import type { MouseEvent } from 'react'
import type { SidebarProps } from '@app/types'
import { MANAGER_ROLES } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { MODULES } from '@shared/constants'
import { LINK_SELECTOR } from '../../constants'
import { SidebarLink } from '../sidebar-link'
import { SidebarSoonItem } from '../sidebar-soon-item'
import styles from './sidebar.module.css'

export function Sidebar({ id, slug, role, ref, onToggle }: SidebarProps) {
  const isManager = MANAGER_ROLES.includes(role)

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
        <SidebarLink
          to={ROUTES.WORKSPACE}
          slug={slug}
          labelKey="shell.nav.overview"
          icon={House}
          isExact
        />
        {MODULES.map(({ id: moduleId, labelKey, icon }) => (
          <SidebarSoonItem key={moduleId} labelKey={labelKey} icon={icon} />
        ))}
        <SidebarLink
          to={ROUTES.MEMBERS}
          slug={slug}
          labelKey="shell.nav.members"
          icon={Users}
        />
        {isManager && (
          <SidebarLink
            to={ROUTES.SETTINGS}
            slug={slug}
            labelKey="shell.nav.settings"
            icon={Settings}
          />
        )}
        {isManager && (
          <SidebarLink
            to={ROUTES.LOG}
            slug={slug}
            labelKey="shell.nav.log"
            icon={ScrollText}
          />
        )}
      </ul>
    </nav>
  )
}
