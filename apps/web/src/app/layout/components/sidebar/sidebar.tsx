import { House, ListChecks, ScrollText, Settings, Users } from 'lucide-react'
import type { SidebarProps } from '@app/types'
import { MANAGER_ROLES } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { MODULES } from '@shared/constants'
import { useIsSidebarCollapsed } from '../../hooks'
import { SidebarLink } from '../sidebar-link'
import { SidebarProjects } from '../sidebar-projects'
import { SidebarShell } from '../sidebar-shell'
import { SidebarSearchItem } from '../sidebar-search-item'
import { SidebarSoonItem } from '../sidebar-soon-item'

export function Sidebar({ id, slug, role, ref, onToggle }: SidebarProps) {
  const isCollapsed = useIsSidebarCollapsed()

  const isManager = MANAGER_ROLES.includes(role)

  return (
    <SidebarShell id={id} ref={ref} onToggle={onToggle}>
      <SidebarSearchItem />
      <SidebarLink
        to={ROUTES.WORKSPACE}
        slug={slug}
        labelKey="shell.nav.overview"
        shortcutId="goOverview"
        icon={House}
        isCollapsed={isCollapsed}
        isExact
      />
      <SidebarLink
        to={ROUTES.MY_TASKS}
        slug={slug}
        labelKey="shell.nav.myTasks"
        shortcutId="goMyTasks"
        icon={ListChecks}
        isCollapsed={isCollapsed}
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
    </SidebarShell>
  )
}
