import type { ReactNode } from 'react'
import type { HeaderProps } from './header.types'
import type { SidebarSlot } from './sidebar-slot.types'

export interface BaseLayoutProps {
  renderHeader?: (props: HeaderProps) => ReactNode
  renderSidebar?: (slot: SidebarSlot) => ReactNode
}
