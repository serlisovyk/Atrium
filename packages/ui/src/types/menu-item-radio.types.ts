import type { PropsWithChildren } from 'react'

export interface MenuItemRadioProps extends PropsWithChildren {
  isChecked: boolean
  onSelect: () => void
}
