import type { Ref, ToggleEvent } from 'react'
import type { WorkspaceRole } from '@atrium/shared'

export interface SidebarProps {
  id: string
  slug: string
  role: WorkspaceRole
  ref?: Ref<HTMLElement>
  onToggle?: (event: ToggleEvent<HTMLElement>) => void
}
