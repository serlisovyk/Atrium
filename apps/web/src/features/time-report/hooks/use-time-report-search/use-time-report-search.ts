import { getRouteApi } from '@tanstack/react-router'
import type { TimeReportSearch } from '../../types'

const projectRoute = getRouteApi('/_shell/workspaces/$slug/projects/$key/_project')

export function useTimeReportSearch() {
  const search = projectRoute.useSearch()

  const navigate = projectRoute.useNavigate()

  const change = (changes: TimeReportSearch) => {
    void navigate({
      search: (previous) => ({ ...previous, ...changes }),
      resetScroll: false,
    })
  }

  return { search, change }
}
