import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { DeleteProjectRequest } from '@atrium/shared'
import { API_QUERY_KEYS, ROUTES } from '@shared/config'
import { useWorkspace } from '@features/workspaces'
import { useDeleteProjectMutation } from '../../queries'
import { useProject } from '../use-project'

export function useDeleteProject() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { slug } = useWorkspace()

  const { key } = useProject()

  const { deleteProject } = useDeleteProjectMutation(slug, key)

  const remove = async (request: DeleteProjectRequest) => {
    await deleteProject(request)

    await navigate({ to: ROUTES.PROJECTS, params: { slug } })

    queryClient.removeQueries({ queryKey: API_QUERY_KEYS.project(slug, key) })

    await queryClient.invalidateQueries({ queryKey: API_QUERY_KEYS.projects(slug) })
  }

  return { remove }
}
