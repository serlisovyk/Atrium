import { useQueryClient } from '@tanstack/react-query'
import { API_QUERY_KEYS } from '@shared/config'
import { useProjectRooms, useSocketEvents } from '@shared/realtime'
import { PROJECT_ROOM_SUBSCRIPTIONS, useProjectGroups } from '@features/projects'

export function useMyTasksRealtime(slug: string) {
  const queryClient = useQueryClient()

  const { activeProjects } = useProjectGroups(slug)

  const projectIds = activeProjects.map(({ id }) => id)

  useProjectRooms(projectIds)

  useSocketEvents(PROJECT_ROOM_SUBSCRIPTIONS, () => {
    void queryClient.invalidateQueries({ queryKey: API_QUERY_KEYS.myTasks(slug) })
  })
}
