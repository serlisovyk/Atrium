import { useNavigate } from '@tanstack/react-router'
import type { DeleteWorkspaceRequest } from '@atrium/shared'
import { ROUTES } from '@shared/config'
import { useDeleteWorkspaceMutation } from '../use-delete-workspace-mutation'
import { useWorkspace } from '../use-workspace'

export function useDeleteWorkspace() {
  const navigate = useNavigate()

  const { slug } = useWorkspace()

  const { mutateAsync } = useDeleteWorkspaceMutation(slug)

  const remove = async (request: DeleteWorkspaceRequest) => {
    await mutateAsync(request)

    await navigate({ to: ROUTES.HOME })
  }

  return { remove }
}
