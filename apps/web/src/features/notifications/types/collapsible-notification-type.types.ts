import type { COLLAPSIBLE_NOTIFICATION_TYPES } from '../constants'

export type CollapsibleNotificationType =
  (typeof COLLAPSIBLE_NOTIFICATION_TYPES)[number]
