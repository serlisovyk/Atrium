import type { PasswordResetLinkResponse } from '@atrium/shared'

export interface ResetLinkDialogProps {
  link: PasswordResetLinkResponse | undefined
  onClose: () => void
}
