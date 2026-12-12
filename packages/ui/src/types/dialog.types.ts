import type { PropsWithChildren } from 'react'

export type DialogSize = 'narrow' | 'medium' | 'wide'

export interface DialogProps extends PropsWithChildren {
  title: string
  size?: DialogSize
  closeLabel: string
  isOpen: boolean
  onClose: () => void
}
