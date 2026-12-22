import { Tool } from '@nestjs/mcp'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import {
  createInviteToolSchema,
  listInvitesToolSchema,
  revokeInviteToolSchema,
} from './invites.schema'

export function InvitesListTool() {
  return Tool({
    name: 'list-invites',
    description:
      'List the active invites of a workspace with their ids, roles, expiry and uses. The links are not listed. Only an owner or an admin.',
    inputSchema: listInvitesToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.MEMBERS_READ],
    annotations: { readOnlyHint: true },
  })
}

export function InvitesCreateTool() {
  return Tool({
    name: 'create-invite',
    description:
      'Create an invite to a workspace and get its link. Anyone with the link can join with that role, so give it only to the person invited; it is shown once. The owner invites admins, members and guests; an admin invites members and guests.',
    inputSchema: createInviteToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.MEMBERS_WRITE],
    annotations: { destructiveHint: false },
  })
}

export function InvitesRevokeTool() {
  return Tool({
    name: 'revoke-invite',
    description:
      'Revoke an invite of a workspace by its id from list-invites: its link stops working. The owner revokes any invite; an admin those of members and guests.',
    inputSchema: revokeInviteToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.MEMBERS_WRITE],
    annotations: { destructiveHint: true },
  })
}
