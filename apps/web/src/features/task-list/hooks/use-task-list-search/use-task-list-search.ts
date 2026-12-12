import { getRouteApi } from '@tanstack/react-router'
import { FILTER_KEYS } from '../../constants'
import type { TaskListSearch } from '../../types'

const projectRoute = getRouteApi('/_shell/workspaces/$slug/projects/$key/_project')

const CLEARED_FILTERS: TaskListSearch = {
  statusId: undefined,
  assignee: undefined,
  labelId: undefined,
  priority: undefined,
  deadline: undefined,
  sprint: undefined,
  search: undefined,
  page: undefined,
}

export function useTaskListSearch() {
  const search = projectRoute.useSearch()

  const navigate = projectRoute.useNavigate()

  const isFiltered = FILTER_KEYS.some((key) => search[key] !== undefined)

  const change = (changes: TaskListSearch, isReplace = false) => {
    void navigate({
      search: (previous) => ({ ...previous, ...changes }),
      replace: isReplace,
      resetScroll: false,
    })
  }

  const reset = () => change(CLEARED_FILTERS)

  return { search, isFiltered, change, reset }
}
