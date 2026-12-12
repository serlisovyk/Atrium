import type { ReactNode } from 'react'

export interface ToastProps {
  message: string
  closeLabel: string
  action?: ReactNode
  duration?: number
  isOpen?: boolean
  onClose: () => void
  onExited?: () => void
}
