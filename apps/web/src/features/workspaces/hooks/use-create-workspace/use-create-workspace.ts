import { useNavigate } from '@tanstack/react-router'
import type { CreateWorkspaceRequest } from '@atrium/shared'
import { ROUTES } from '@shared/config'
import { useCreateWorkspaceMutation } from '../use-create-workspace-mutation'

export function useCreateWorkspace() {
  const navigate = useNavigate()

  const { mutateAsync } = useCreateWorkspaceMutation()

  const create = async (request: CreateWorkspaceRequest) => {
    const { workspace } = await mutateAsync(request)

    await navigate({ to: ROUTES.WORKSPACE, params: { slug: workspace.slug } })
  }

  return { create }
}
