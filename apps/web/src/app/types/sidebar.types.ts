import type { Ref, ToggleEvent } from 'react'

export interface SidebarProps {
  id: string
  ref?: Ref<HTMLElement>
  onToggle?: (event: ToggleEvent<HTMLElement>) => void
}
