import { getLocalDate } from '@features/tasks'
import type { TaskListRequest, TaskListSearch } from '../../types'

export function toTaskListRequest(
  search: TaskListSearch,
  now: Date,
): TaskListRequest {
  const { page = 1 } = search

  return {
    statusId: search.statusId,
    assignee: search.assignee,
    labelId: search.labelId,
    priority: search.priority,
    deadline: search.deadline,
    search: search.search,
    sort: search.sort,
    direction: search.direction,
    page,
    today: getLocalDate(now),
  }
}
