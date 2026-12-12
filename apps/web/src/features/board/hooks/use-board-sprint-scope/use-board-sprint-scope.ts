import { getRouteApi } from '@tanstack/react-router'
import { TASK_SPRINT_FILTER } from '@atrium/shared'
import { PROJECT_VIEW } from '@shared/constants'
import type { BoardSprintScope } from '../../types'

const projectRoute = getRouteApi('/_shell/workspaces/$slug/projects/$key/_project')

export function useBoardSprintScope() {
  const { sprint } = projectRoute.useSearch()

  const navigate = projectRoute.useNavigate()

  const scope =
    sprint === TASK_SPRINT_FILTER.ALL
      ? TASK_SPRINT_FILTER.ALL
      : TASK_SPRINT_FILTER.ACTIVE

  const changeScope = (nextScope: BoardSprintScope) => {
    const nextSprint = nextScope === TASK_SPRINT_FILTER.ALL ? nextScope : undefined

    void navigate({ search: (previous) => ({ ...previous, sprint: nextSprint }) })
  }

  const openBacklog = () => {
    void navigate({
      search: (previous) => ({
        ...previous,
        view: PROJECT_VIEW.BACKLOG,
        sprint: undefined,
      }),
    })
  }

  return { scope, changeScope, openBacklog }
}
