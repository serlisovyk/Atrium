export interface ToastState {
  message: string | null
  show: (message: string) => void
  close: () => void
}
