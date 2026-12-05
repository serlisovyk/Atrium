import { useNavigate, useRouter } from '@tanstack/react-router'
import type { UpdateWorkspaceRequest } from '@atrium/shared'
import { ROUTES } from '@shared/config'
import { useUpdateWorkspaceMutation } from '../use-update-workspace-mutation'
import { useWorkspace } from '../use-workspace'

export function useUpdateWorkspace() {
  const navigate = useNavigate()
  const router = useRouter()

  const { slug } = useWorkspace()

  const { mutateAsync } = useUpdateWorkspaceMutation(slug)

  const update = async (request: UpdateWorkspaceRequest) => {
    const { workspace } = await mutateAsync(request)

    if (workspace.slug === slug) return router.invalidate()

    return navigate({
      to: ROUTES.SETTINGS,
      params: { slug: workspace.slug },
      replace: true,
    })
  }

  return { update }
}
