import type { QueryClient } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'
import { readSession } from '@features/auth'
import { ROUTES } from '@shared/config'
import { invitePreviewQueryOptions } from '../../queries'

async function findWorkspaceSlug(queryClient: QueryClient, token: string) {
  try {
    const preview = await queryClient.query({
      ...invitePreviewQueryOptions(token),
      staleTime: 0,
    })

    return preview.workspaceSlug
  } catch {
    return undefined
  }
}

export async function redirectInviteMember(queryClient: QueryClient, token: string) {
  const user = await readSession(queryClient)

  if (user === null) return

  const slug = await findWorkspaceSlug(queryClient, token)

  if (slug === undefined) return

  throw redirect({ to: ROUTES.WORKSPACE, params: { slug }, replace: true })
}
