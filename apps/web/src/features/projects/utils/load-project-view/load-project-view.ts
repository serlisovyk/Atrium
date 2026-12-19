import type { QueryClient } from '@tanstack/react-query'
import { TASK_SPRINT_FILTER } from '@atrium/shared'
import { PROJECT_VIEW } from '@shared/constants'
import { boardQueryOptions } from '@features/board'
import {
  resolveProjectView,
  taskListQueryOptions,
  toTaskListRequest,
} from '@features/task-list'
import { isSprintsEnabled } from '../is-sprints-enabled'
import type { ProjectViewDeps } from '../../types'

export async function loadProjectView(
  queryClient: QueryClient,
  slug: string,
  key: string,
  deps: ProjectViewDeps,
) {
  const hasSprints = isSprintsEnabled(queryClient, slug, key)

  const view = resolveProjectView(deps.view, hasSprints)

  try {
    if (view === PROJECT_VIEW.BOARD) {
      const isWholeProject = hasSprints && deps.sprint === TASK_SPRINT_FILTER.ALL

      const sprint = isWholeProject ? TASK_SPRINT_FILTER.ALL : undefined

      const board = boardQueryOptions(queryClient, slug, key, sprint)

      await queryClient.query({ ...board, staleTime: 'static' })
    }

    if (view === PROJECT_VIEW.LIST) {
      const request = toTaskListRequest({}, new Date(), hasSprints)

      const list = taskListQueryOptions(slug, key, request)

      await queryClient.query({ ...list, staleTime: 'static' })
    }
  } catch {
    return
  }
}
