import type { QueryClient } from '@tanstack/react-query'
import { tasksQueryOptions } from '../../queries'
import { findTask } from '../find-task'

export function getTaskTitle(
  queryClient: QueryClient,
  slug: string,
  key: string,
  number: string,
) {
  const { queryKey } = tasksQueryOptions(slug, key)

  const tasks = queryClient.getQueryData(queryKey)?.tasks
  const task = tasks && findTask(tasks, number)

  if (!task) return `${key}-${number}`

  return `${task.key} ${task.title}`
}
