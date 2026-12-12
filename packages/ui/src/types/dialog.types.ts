import type { PropsWithChildren, ReactNode } from 'react'

export type DialogSize = 'narrow' | 'medium' | 'wide'

export interface DialogProps extends PropsWithChildren {
  title: string
  size?: DialogSize
  headerContent?: ReactNode
  closeLabel: string
  isOpen: boolean
  onClose: () => void
}
