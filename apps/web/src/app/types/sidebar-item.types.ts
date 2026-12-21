import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { ParseKeys } from 'i18next'
import type { ShortcutId } from '@features/shortcuts'

export type SidebarLabelKey = Extract<
  ParseKeys,
  `shell.nav.${string}` | `help.nav.${string}` | `help.sections.${string}`
>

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
    | '/account/access-tokens'
    | '/account/shortcuts'
    | '/account/notifications'
    | '/saved'
    | '/admin/users'
    | '/admin/audit'
    | '/admin/jobs'
    | '/help'
    | '/help/$section'
  slug?: string
  section?: string
  query?: string
  isKeepingSearch?: boolean
  shortcutId?: ShortcutId
  action?: ReactNode
  isExact?: boolean
}
