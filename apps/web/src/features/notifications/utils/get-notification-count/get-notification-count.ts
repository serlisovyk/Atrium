import { SINGLE_EVENT_COUNT } from '../../constants'
import { notificationCountSchema } from '../../schemas'

export function getNotificationCount(data: Record<string, unknown>) {
  const { data: parsed } = notificationCountSchema.safeParse(data)

  if (!parsed) return SINGLE_EVENT_COUNT

  return parsed.count
}
