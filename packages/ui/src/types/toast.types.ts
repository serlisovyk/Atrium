export interface ToastProps {
  message: string
  closeLabel: string
  duration?: number
  isOpen?: boolean
  onClose: () => void
  onExited?: () => void
}
