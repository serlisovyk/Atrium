import { storage } from '@shared/utils/local-storage'
import { recentTasksSchema } from '../../schemas'
import { getRecentTasksKey } from '../get-recent-tasks-key'

export function readRecentTasks(userId: string) {
  return storage.read(getRecentTasksKey(userId), recentTasksSchema) ?? []
}
