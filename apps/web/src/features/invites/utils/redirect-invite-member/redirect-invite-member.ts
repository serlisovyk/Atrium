import type { QueryClient } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'
import { ERROR_CODE } from '@atrium/shared'
import { readSession } from '@features/auth'
import { parseApiError } from '@shared/api'
import { ROUTES } from '@shared/config'
import { invitesService } from '../../invites-service'
import { invitePreviewQueryOptions } from '../../queries'

async function isLinkDead(queryClient: QueryClient, token: string) {
  try {
    await queryClient.query({ ...invitePreviewQueryOptions(token), staleTime: 0 })

    return false
  } catch (error) {
    return parseApiError(error).code === ERROR_CODE.NOT_FOUND
  }
}

async function findWorkspaceSlug(token: string) {
  try {
    const { workspaceSlug } = await invitesService.accept(token)

    return workspaceSlug
  } catch {
    return null
  }
}

export async function redirectInviteMember(queryClient: QueryClient, token: string) {
  const user = await readSession(queryClient)

  if (user === null) return

  const isDead = await isLinkDead(queryClient, token)

  if (!isDead) return

  const slug = await findWorkspaceSlug(token)

  if (slug === null) return

  throw redirect({ to: ROUTES.WORKSPACE, params: { slug }, replace: true })
}
