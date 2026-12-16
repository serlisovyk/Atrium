import type { PropsWithChildren, ReactNode } from 'react'

export type DialogSize = 'narrow' | 'medium' | 'wide'

export type DialogPlacement = 'center' | 'top'

export interface DialogProps extends PropsWithChildren {
  title: string
  size?: DialogSize
  placement?: DialogPlacement
  headerContent?: ReactNode
  closeLabel: string
  isOpen: boolean
  onClose: () => void
}
