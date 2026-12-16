import type { PropsWithChildren } from 'react'
import type { Notification } from '@atrium/shared'

export interface NotificationLinkProps extends PropsWithChildren {
  notification: Notification
  className?: string
  onClick: () => void
}
