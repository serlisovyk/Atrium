import { getRouteApi } from '@tanstack/react-router'
import { PROJECT_VIEW } from '@shared/constants'
import type { MyTasksView } from '../../types'

const myTasksRoute = getRouteApi('/_shell/workspaces/$slug/my-tasks')

export function useMyTasksView() {
  const { view = PROJECT_VIEW.LIST } = myTasksRoute.useSearch()

  const navigate = myTasksRoute.useNavigate()

  const changeView = (nextView: MyTasksView) => {
    const searchView = nextView === PROJECT_VIEW.BOARD ? nextView : undefined

    void navigate({ search: { view: searchView }, resetScroll: false })
  }

  return { view, changeView }
}
