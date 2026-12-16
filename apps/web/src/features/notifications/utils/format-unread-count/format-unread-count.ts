import { NOTIFICATION_COUNT_LIMIT } from '../../constants'

export function formatUnreadCount(count: number) {
  if (count > NOTIFICATION_COUNT_LIMIT) return `${NOTIFICATION_COUNT_LIMIT}+`

  return String(count)
}
