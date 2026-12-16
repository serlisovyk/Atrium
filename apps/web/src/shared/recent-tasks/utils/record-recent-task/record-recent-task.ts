import { storage } from '@shared/utils/local-storage'
import { RECENT_TASKS_MAX } from '../../constants'
import type { NewRecentTask, RecentTask } from '../../types'
import { getRecentTasksKey } from '../get-recent-tasks-key'
import { readRecentTasks } from '../read-recent-tasks'

function isSameTask(task: RecentTask, other: NewRecentTask) {
  return (
    task.workspaceSlug === other.workspaceSlug &&
    task.projectKey === other.projectKey &&
    task.number === other.number
  )
}

export function recordRecentTask(userId: string, newTask: NewRecentTask) {
  const others = readRecentTasks(userId).filter((task) => !isSameTask(task, newTask))

  const tasks = [{ ...newTask, openedAt: Date.now() }, ...others]

  storage.write(
    getRecentTasksKey(userId),
    JSON.stringify(tasks.slice(0, RECENT_TASKS_MAX)),
  )
}
