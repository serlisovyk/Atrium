import { NOTIFICATION_TEXT_TYPES } from '../../constants'
import type { NotificationTextType } from '../../types'

export function isNotificationTextType(type: string): type is NotificationTextType {
  return NOTIFICATION_TEXT_TYPES.some((known) => known === type)
}
