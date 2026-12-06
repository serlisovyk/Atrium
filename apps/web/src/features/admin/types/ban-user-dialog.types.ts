import type { AdminUser } from '@atrium/shared'

export interface BanUserDialogProps {
  user: AdminUser
  isOpen: boolean
  onClose: () => void
}
