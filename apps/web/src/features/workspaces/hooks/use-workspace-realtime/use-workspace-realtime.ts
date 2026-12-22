import { useQueryClient } from '@tanstack/react-query'
import { getRouteApi, useNavigate, useRouter } from '@tanstack/react-router'
import { API_QUERY_KEYS } from '@shared/config'
import {
  ACCESS_REVOKED_SUBSCRIPTIONS,
  useSocketEvents,
  useWorkspaceRoom,
} from '@shared/realtime'
import {
  PROJECT_CHANGED_SUBSCRIPTIONS,
  PROJECT_DELETED_SUBSCRIPTIONS,
  WORKSPACE_UPDATED_SUBSCRIPTIONS,
} from '../../constants'
import { useWorkspace } from '../use-workspace'

const workspaceRoute = getRouteApi('/_shell/workspaces/$slug')

export function useWorkspaceRealtime() {
  const navigate = useNavigate()
  const router = useRouter()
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

  const refetchWorkspace = async () => {
    await queryClient.invalidateQueries({
      queryKey: API_QUERY_KEYS.workspace(slug),
      exact: true,
    })
    await router.invalidate()
  }

  const moveToAddress = async (nextSlug: string) => {
    await navigate({
      to: '.',
      params: (params) => ({ ...params, slug: nextSlug }),
      search: true,
      replace: true,
    })

    queryClient.removeQueries({ queryKey: API_QUERY_KEYS.workspace(slug) })
  }

  useSocketEvents(WORKSPACE_UPDATED_SUBSCRIPTIONS, ({ workspace }) => {
    if (workspace.id !== workspaceId) return

    void queryClient.invalidateQueries({ queryKey: API_QUERY_KEYS.WORKSPACES })
    void (workspace.slug === slug
      ? refetchWorkspace()
      : moveToAddress(workspace.slug))
  })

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
