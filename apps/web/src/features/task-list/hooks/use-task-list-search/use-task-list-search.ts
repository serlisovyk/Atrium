import { getRouteApi } from '@tanstack/react-router'
import type { TaskListSearch } from '../../types'

const projectRoute = getRouteApi('/_shell/workspaces/$slug/projects/$key/_project')

export function useTaskListSearch() {
  const search = projectRoute.useSearch()

  const navigate = projectRoute.useNavigate()

  const change = (changes: TaskListSearch, isReplace = false) => {
    void navigate({
      search: (previous) => ({ ...previous, ...changes }),
      replace: isReplace,
    })
  }

  return { search, change }
}
