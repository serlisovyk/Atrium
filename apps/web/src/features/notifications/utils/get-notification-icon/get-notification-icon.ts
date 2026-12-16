import { DEFAULT_NOTIFICATION_ICON, NOTIFICATION_ICONS } from '../../constants'
import { isNotificationTextType } from '../is-notification-text-type'

export function getNotificationIcon(type: string) {
  if (!isNotificationTextType(type)) return { icon: DEFAULT_NOTIFICATION_ICON }

  return { icon: NOTIFICATION_ICONS[type] }
}
