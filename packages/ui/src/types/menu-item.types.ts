import type { PropsWithChildren } from 'react'

export interface MenuItemProps extends PropsWithChildren {
  onSelect: () => void
}
