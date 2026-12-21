import { getLocalDate } from '@shared/utils/get-local-date'
import type { TaskListRequest, TaskListSearch } from '../../types'

export function toTaskListRequest(
  search: TaskListSearch,
  now: Date,
  hasSprints: boolean,
): TaskListRequest {
  const { page = 1 } = search

  const sprint = hasSprints ? search.sprint : undefined

  return {
    statusId: search.statusId,
    assignee: search.assignee,
    labelId: search.labelId,
    priority: search.priority,
    deadline: search.deadline,
    sprint,
    search: search.search,
    sort: search.sort,
    direction: search.direction,
    page,
    today: getLocalDate(now),
  }
}
