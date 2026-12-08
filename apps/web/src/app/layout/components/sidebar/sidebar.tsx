import { House, ScrollText, Settings, Users } from 'lucide-react'
import type { MouseEvent } from 'react'
import type { SidebarProps } from '@app/types'
import { MANAGER_ROLES } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { MODULES } from '@shared/constants'
import { LINK_SELECTOR } from '../../constants'
import { useIsSidebarCollapsed, useToggleSidebar } from '../../hooks'
import { SidebarLink } from '../sidebar-link'
import { SidebarProjects } from '../sidebar-projects'
import { SidebarSoonItem } from '../sidebar-soon-item'
import { SidebarToggle } from '../sidebar-toggle'
import styles from './sidebar.module.css'

export function Sidebar({ id, slug, role, ref, onToggle }: SidebarProps) {
  const isCollapsed = useIsSidebarCollapsed()
  const toggleSidebar = useToggleSidebar()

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
          shortcutId="goOverview"
          icon={House}
          isCollapsed={isCollapsed}
          isExact
        />
        <SidebarProjects slug={slug} isCollapsed={isCollapsed} />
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
          shortcutId="goMembers"
          icon={Users}
          isCollapsed={isCollapsed}
        />
        {isManager && (
          <SidebarLink
            to={ROUTES.SETTINGS}
            slug={slug}
            labelKey="shell.nav.settings"
            shortcutId="goSettings"
            icon={Settings}
            isCollapsed={isCollapsed}
          />
        )}
        {isManager && (
          <SidebarLink
            to={ROUTES.LOG}
            slug={slug}
            labelKey="shell.nav.log"
            shortcutId="goLog"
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
