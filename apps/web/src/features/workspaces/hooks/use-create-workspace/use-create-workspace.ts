import { useNavigate } from '@tanstack/react-router'
import type { CreateWorkspaceRequest } from '@atrium/shared'
import { ROUTES } from '@shared/config'
import { useCreateWorkspaceMutation } from '../../queries'

export function useCreateWorkspace() {
  const navigate = useNavigate()

  const { createWorkspace } = useCreateWorkspaceMutation()

  const create = async (request: CreateWorkspaceRequest) => {
    const { workspace } = await createWorkspace(request)

    await navigate({ to: ROUTES.WORKSPACE, params: { slug: workspace.slug } })
  }

  return { create }
}
