import { RECENT_TASKS_KEY_PREFIX } from '../../constants'

export function getRecentTasksKey(userId: string) {
  return `${RECENT_TASKS_KEY_PREFIX}${userId}`
}
