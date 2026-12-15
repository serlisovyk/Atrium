import type { MemberRole } from '@atrium/shared'
import {
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { InviteLinkService, InvitesService } from '@modules/workspaces/invites'
import { INVITE_PATH } from './demo.constants'
import type { DemoContext, DemoInvite, DemoPerson, InviteTerms } from './demo.types'

export async function findDemoContext(
  demo: DemoContext,
  person: DemoPerson,
  slug: string,
): Promise<WorkspaceContext> {
  const workspaceAccessService = demo.get(WorkspaceAccessService)

  const context = await workspaceAccessService.findContext(person.id, slug)

  if (!context) {
    throw new Error(`${person.email} is not a member of the workspace "${slug}"`)
  }

  return context
}

export async function createDemoInvite(
  demo: DemoContext,
  context: WorkspaceContext,
  inviter: DemoPerson,
  role: MemberRole,
  terms: InviteTerms,
): Promise<DemoInvite> {
  const invitesService = demo.get(InvitesService)

  const { invite, token } = await invitesService.create(context, inviter.id, {
    role,
    ...terms,
  })

  return { id: invite.id, token }
}

export async function joinWithInvite(
  demo: DemoContext,
  token: string,
  keys: readonly string[],
): Promise<void> {
  const inviteLinkService = demo.get(InviteLinkService)

  for (const key of keys) {
    await inviteLinkService.accept(demo.registry.person(key).id, token)
  }
}

export function toInviteUrl(demo: DemoContext, token: string): string {
  return `${demo.settings.webUrl}${INVITE_PATH}/${token}`
}
