import type { ReactNode } from 'react'
import type { SidebarSlot } from './sidebar-slot.types'

export interface BaseLayoutProps {
  renderSidebar?: (slot: SidebarSlot) => ReactNode
}
