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
    | '/workspaces/$slug/projects'
    | '/workspaces/$slug/members'
    | '/workspaces/$slug/settings'
    | '/workspaces/$slug/log'
  slug: string
  shortcutId?: ShortcutId
  isExact?: boolean
}
