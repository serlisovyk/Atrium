import type { PropsWithChildren, Ref, ToggleEvent } from 'react'

export interface SidebarShellProps extends PropsWithChildren {
  id: string
  ref?: Ref<HTMLElement>
  onToggle?: (event: ToggleEvent<HTMLElement>) => void
}
