export interface ToastProps {
  message: string
  closeLabel: string
  duration?: number
  onClose: () => void
}
