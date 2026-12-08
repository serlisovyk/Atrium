import type { Ref, ToggleEvent } from 'react'

export interface SidebarSlot {
  id: string
  ref: Ref<HTMLElement>
  onToggle: (event: ToggleEvent<HTMLElement>) => void
}
