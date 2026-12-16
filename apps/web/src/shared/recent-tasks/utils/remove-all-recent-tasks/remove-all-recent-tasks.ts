import { storage } from '@shared/utils/local-storage'
import { RECENT_TASKS_KEY_PREFIX } from '../../constants'

export function removeAllRecentTasks() {
  for (const key of storage.keys(RECENT_TASKS_KEY_PREFIX)) storage.remove(key)
}
