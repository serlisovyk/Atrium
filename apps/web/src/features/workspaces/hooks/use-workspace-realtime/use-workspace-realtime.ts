import { useQueryClient } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { API_QUERY_KEYS } from '@shared/config'
import {
  ACCESS_REVOKED_SUBSCRIPTIONS,
  useSocketEvents,
  useWorkspaceRoom,
} from '@shared/realtime'
import {
  PROJECT_CHANGED_SUBSCRIPTIONS,
  PROJECT_DELETED_SUBSCRIPTIONS,
} from '../../constants'
import { useWorkspace } from '../use-workspace'

const workspaceRoute = getRouteApi('/_shell/workspaces/$slug')

export function useWorkspaceRealtime() {
  const queryClient = useQueryClient()
  const { slug } = workspaceRoute.useParams()

  const { id: workspaceId } = useWorkspace()

  useWorkspaceRoom(workspaceId)

  const refetchProjectList = () => {
    void queryClient.invalidateQueries({
      queryKey: API_QUERY_KEYS.projects(slug),
      exact: true,
    })
  }

  useSocketEvents(PROJECT_CHANGED_SUBSCRIPTIONS, ({ project }) => {
    refetchProjectList()
    void queryClient.invalidateQueries({
      queryKey: API_QUERY_KEYS.project(slug, project.key),
    })
  })

  useSocketEvents(PROJECT_DELETED_SUBSCRIPTIONS, refetchProjectList)

  useSocketEvents(ACCESS_REVOKED_SUBSCRIPTIONS, (event) => {
    void queryClient.invalidateQueries({ queryKey: API_QUERY_KEYS.WORKSPACES })

    if (event.workspaceId !== workspaceId) return

    if (event.projectId !== null) {
      refetchProjectList()

      return
    }

    void queryClient.invalidateQueries({ queryKey: API_QUERY_KEYS.workspace(slug) })
  })
}
