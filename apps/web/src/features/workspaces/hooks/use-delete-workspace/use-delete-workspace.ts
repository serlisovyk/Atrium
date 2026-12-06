import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { DeleteWorkspaceRequest } from '@atrium/shared'
import { API_QUERY_KEYS, ROUTES } from '@shared/config'
import { useDeleteWorkspaceMutation } from '../../queries'
import { useWorkspace } from '../use-workspace'

export function useDeleteWorkspace() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { slug } = useWorkspace()

  const { deleteWorkspace } = useDeleteWorkspaceMutation(slug)

  const remove = async (request: DeleteWorkspaceRequest) => {
    await deleteWorkspace(request)

    await navigate({ to: ROUTES.HOME })

    queryClient.removeQueries({ queryKey: API_QUERY_KEYS.workspace(slug) })
  }

  return { remove }
}
