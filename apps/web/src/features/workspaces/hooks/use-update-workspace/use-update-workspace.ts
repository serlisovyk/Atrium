import { useNavigate, useRouter } from '@tanstack/react-router'
import type { UpdateWorkspaceRequest } from '@atrium/shared'
import { ROUTES } from '@shared/config'
import { useUpdateWorkspaceMutation } from '../../queries'
import { useWorkspace } from '../use-workspace'

export function useUpdateWorkspace() {
  const navigate = useNavigate()
  const router = useRouter()

  const { slug } = useWorkspace()

  const { updateWorkspace } = useUpdateWorkspaceMutation(slug)

  const update = async (request: UpdateWorkspaceRequest) => {
    const { workspace } = await updateWorkspace(request)

    if (workspace.slug === slug) return router.invalidate()

    return navigate({
      to: ROUTES.SETTINGS,
      params: { slug: workspace.slug },
      replace: true,
    })
  }

  return { update }
}
