import type { QueryClient } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { workspacesQueryOptions } from '../../workspaces-query'

export async function redirectToWorkspace(queryClient: QueryClient) {
  const { workspaces, lastWorkspaceSlug } = await queryClient.query({
    ...workspacesQueryOptions,
    staleTime: 0,
  })

  const slug = lastWorkspaceSlug ?? workspaces[0]?.slug

  if (!slug) return

  throw redirect({ to: ROUTES.WORKSPACE, params: { slug }, replace: true })
}
