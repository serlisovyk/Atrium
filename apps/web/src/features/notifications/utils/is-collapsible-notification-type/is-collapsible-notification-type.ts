import { COLLAPSIBLE_NOTIFICATION_TYPES } from '../../constants'
import type { CollapsibleNotificationType } from '../../types'

export function isCollapsibleNotificationType(
  type: string,
): type is CollapsibleNotificationType {
  return COLLAPSIBLE_NOTIFICATION_TYPES.some((known) => known === type)
}
