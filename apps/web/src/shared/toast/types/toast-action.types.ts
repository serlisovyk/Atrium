export interface ToastAction {
  label: string
  duration?: number
  onClick: () => void
}
