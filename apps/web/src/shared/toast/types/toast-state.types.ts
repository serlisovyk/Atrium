import type { ToastLink } from './toast-link.types'

export interface ToastState {
  message: string | null
  link: ToastLink | null
  show: (message: string, link?: ToastLink) => void
  close: () => void
}
