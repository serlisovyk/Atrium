import type { LucideIcon } from 'lucide-react'
import type { ParseKeys } from 'i18next'

export type SidebarLabelKey = Extract<ParseKeys, `shell.nav.${string}`>

export interface SidebarSoonItemProps {
  labelKey: SidebarLabelKey
  icon: LucideIcon
}

export interface SidebarLinkProps extends SidebarSoonItemProps {
  to: '/w/$slug' | '/w/$slug/members'
  slug: string
  isExact?: boolean
}
