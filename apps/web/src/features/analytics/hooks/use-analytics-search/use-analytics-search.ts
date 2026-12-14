import { getRouteApi } from '@tanstack/react-router'
import { ANALYTICS_WEEKS_DEFAULT } from '@atrium/shared'
import { parseAnalyticsSearch } from '../../utils'

const analyticsRoute = getRouteApi(
  '/_shell/workspaces/$slug/projects/$key/analytics',
)

export function useAnalyticsSearch() {
  const { weeks = ANALYTICS_WEEKS_DEFAULT } = analyticsRoute.useSearch()

  const navigate = analyticsRoute.useNavigate()

  const changeWeeks = (value: string) => {
    void navigate({
      search: parseAnalyticsSearch({ weeks: value }),
      resetScroll: false,
    })
  }

  return { weeks, changeWeeks }
}
