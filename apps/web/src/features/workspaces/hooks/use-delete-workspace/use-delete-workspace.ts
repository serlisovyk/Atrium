import { useNavigate } from '@tanstack/react-router'
import type { DeleteWorkspaceRequest } from '@atrium/shared'
import { ROUTES } from '@shared/config'
import { useDeleteWorkspaceMutation } from '../../queries'
import { useWorkspace } from '../use-workspace'

export function useDeleteWorkspace() {
  const navigate = useNavigate()

  const { slug } = useWorkspace()

  const { deleteWorkspace } = useDeleteWorkspaceMutation(slug)

  const remove = async (request: DeleteWorkspaceRequest) => {
    await deleteWorkspace(request)

    await navigate({ to: ROUTES.HOME })
  }

  return { remove }
}
