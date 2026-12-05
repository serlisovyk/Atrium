import type { PropsWithChildren } from 'react'

export interface DialogProps extends PropsWithChildren {
  title: string
  closeLabel: string
  isOpen: boolean
  onClose: () => void
}
