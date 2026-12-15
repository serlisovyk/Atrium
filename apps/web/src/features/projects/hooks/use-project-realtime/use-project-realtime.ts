import { useQueryClient } from '@tanstack/react-query'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { API_QUERY_KEYS, ROUTES } from '@shared/config'
import {
  ACCESS_REVOKED_SUBSCRIPTIONS,
  useProjectRoom,
  useSocketEvents,
} from '@shared/realtime'
import { useShowToast } from '@shared/toast'
import {
  LABEL_ROOM_SUBSCRIPTIONS,
  PROJECT_ROOM_SUBSCRIPTIONS,
  SPRINT_ROOM_SUBSCRIPTIONS,
  TASK_TEMPLATE_ROOM_SUBSCRIPTIONS,
  TRASH_ROOM_SUBSCRIPTIONS,
} from '../../constants'
import { useProject } from '../use-project'

const projectRoute = getRouteApi('/_shell/workspaces/$slug/projects/$key')

export function useProjectRealtime() {
  const { t } = useTranslation()

  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { slug, key } = projectRoute.useParams()

  const showToast = useShowToast()

  const { id: projectId } = useProject()

  useProjectRoom(projectId)

  useSocketEvents(PROJECT_ROOM_SUBSCRIPTIONS, (event) => {
    if (event.projectId !== projectId) return

    void queryClient.invalidateQueries({
      queryKey: API_QUERY_KEYS.projectTasks(slug, key),
    })
    void queryClient.invalidateQueries({
      queryKey: API_QUERY_KEYS.projectStatuses(slug, key),
    })
  })

  useSocketEvents(TRASH_ROOM_SUBSCRIPTIONS, (event) => {
    if (event.projectId !== projectId) return

    void queryClient.invalidateQueries({
      queryKey: API_QUERY_KEYS.projectTrash(slug, key),
    })
  })

  useSocketEvents(LABEL_ROOM_SUBSCRIPTIONS, (event) => {
    if (event.projectId !== projectId) return

    void queryClient.invalidateQueries({
      queryKey: API_QUERY_KEYS.projectLabels(slug, key),
    })
    void queryClient.invalidateQueries({
      queryKey: API_QUERY_KEYS.projectTaskTemplates(slug, key),
    })
  })

  useSocketEvents(TASK_TEMPLATE_ROOM_SUBSCRIPTIONS, (event) => {
    if (event.projectId !== projectId) return

    void queryClient.invalidateQueries({
      queryKey: API_QUERY_KEYS.projectTaskTemplates(slug, key),
    })
  })

  useSocketEvents(SPRINT_ROOM_SUBSCRIPTIONS, (event) => {
    if (event.projectId !== projectId) return

    void queryClient.invalidateQueries({
      queryKey: API_QUERY_KEYS.projectSprints(slug, key),
    })
    void queryClient.invalidateQueries({
      queryKey: API_QUERY_KEYS.projectTasks(slug, key),
    })
  })

  useSocketEvents(ACCESS_REVOKED_SUBSCRIPTIONS, (event) => {
    if (event.projectId !== projectId) return

    const isDeletingIt =
      queryClient.isMutating({ mutationKey: API_QUERY_KEYS.DELETE_PROJECT }) > 0

    if (isDeletingIt) return

    showToast(t('projects.lost'))
    void navigate({ to: ROUTES.PROJECTS, params: { slug }, replace: true })
  })
}
