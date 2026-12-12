import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { ParseKeys } from 'i18next'
import type { ShortcutId } from '@features/shortcuts'

export type SidebarLabelKey = Extract<ParseKeys, `shell.nav.${string}`>

export interface SidebarSoonItemProps {
  labelKey: SidebarLabelKey
  icon: LucideIcon
  isCollapsed: boolean
}

export interface SidebarLinkProps extends SidebarSoonItemProps {
  to:
    | '/workspaces/$slug'
    | '/workspaces/$slug/my-tasks'
    | '/workspaces/$slug/projects'
    | '/workspaces/$slug/members'
    | '/workspaces/$slug/settings'
    | '/workspaces/$slug/log'
    | '/account'
    | '/account/security'
    | '/account/shortcuts'
    | '/admin/users'
    | '/admin/audit'
  slug?: string
  shortcutId?: ShortcutId
  action?: ReactNode
  isExact?: boolean
}
