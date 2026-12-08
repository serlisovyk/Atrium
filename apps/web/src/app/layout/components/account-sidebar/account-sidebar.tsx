import type { SidebarSlot } from '@app/types'
import { useServerAdminQuery } from '@features/auth'
import { ACCOUNT_LINKS, ADMIN_LINKS } from '../../constants'
import { useIsSidebarCollapsed } from '../../hooks'
import { SidebarLink } from '../sidebar-link'
import { SidebarShell } from '../sidebar-shell'

export function AccountSidebar({ id, ref, onToggle }: SidebarSlot) {
  const isCollapsed = useIsSidebarCollapsed()

  const { isServerAdmin } = useServerAdminQuery()

  const links = isServerAdmin ? [...ACCOUNT_LINKS, ...ADMIN_LINKS] : ACCOUNT_LINKS

  return (
    <SidebarShell id={id} ref={ref} onToggle={onToggle}>
      {links.map(({ to, labelKey, icon }) => (
        <SidebarLink
          key={to}
          to={to}
          labelKey={labelKey}
          icon={icon}
          isCollapsed={isCollapsed}
          isExact
        />
      ))}
    </SidebarShell>
  )
}
