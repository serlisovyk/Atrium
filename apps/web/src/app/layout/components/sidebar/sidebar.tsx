import { House, ScrollText, Settings, Users } from 'lucide-react'
import type { MouseEvent } from 'react'
import type { SidebarProps } from '@app/types'
import { MANAGER_ROLES } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { MODULES } from '@shared/constants'
import { LINK_SELECTOR } from '../../constants'
import {
  useIsSidebarCollapsed,
  useSidebarShortcut,
  useToggleSidebar,
} from '../../hooks'
import { SidebarLink } from '../sidebar-link'
import { SidebarSoonItem } from '../sidebar-soon-item'
import { SidebarToggle } from '../sidebar-toggle'
import styles from './sidebar.module.css'

export function Sidebar({ id, slug, role, ref, onToggle }: SidebarProps) {
  const isCollapsed = useIsSidebarCollapsed()
  const toggleSidebar = useToggleSidebar()

  useSidebarShortcut()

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
      data-collapsed={isCollapsed}
      onToggle={onToggle}
      onClick={handleClick}
    >
      <ul className={styles.list}>
        <SidebarLink
          to={ROUTES.WORKSPACE}
          slug={slug}
          labelKey="shell.nav.overview"
          icon={House}
          isCollapsed={isCollapsed}
          isExact
        />
        {MODULES.map(({ id: moduleId, labelKey, icon }) => (
          <SidebarSoonItem
            key={moduleId}
            labelKey={labelKey}
            icon={icon}
            isCollapsed={isCollapsed}
          />
        ))}
        <SidebarLink
          to={ROUTES.MEMBERS}
          slug={slug}
          labelKey="shell.nav.members"
          icon={Users}
          isCollapsed={isCollapsed}
        />
        {isManager && (
          <SidebarLink
            to={ROUTES.SETTINGS}
            slug={slug}
            labelKey="shell.nav.settings"
            icon={Settings}
            isCollapsed={isCollapsed}
          />
        )}
        {isManager && (
          <SidebarLink
            to={ROUTES.LOG}
            slug={slug}
            labelKey="shell.nav.log"
            icon={ScrollText}
            isCollapsed={isCollapsed}
          />
        )}
      </ul>
      <SidebarToggle
        sidebarId={id}
        isCollapsed={isCollapsed}
        onToggle={toggleSidebar}
      />
    </nav>
  )
}
