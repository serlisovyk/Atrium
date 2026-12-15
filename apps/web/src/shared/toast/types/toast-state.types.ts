import type { ToastAction } from './toast-action.types'
import type { ToastLink } from './toast-link.types'

export interface ToastState {
  message: string | null
  link: ToastLink | null
  action: ToastAction | null
  show: (message: string, link?: ToastLink) => void
  showWithAction: (message: string, action: ToastAction) => void
  close: () => void
}
