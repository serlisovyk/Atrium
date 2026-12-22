import { Tool } from '@nestjs/mcp'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import {
  changeMemberRoleToolSchema,
  listMembersToolSchema,
  removeMemberToolSchema,
} from './members.schema'

export function MembersListTool() {
  return Tool({
    name: 'list-members',
    description:
      'List the members of a workspace: names, emails and roles. The other tools name a member by email.',
    inputSchema: listMembersToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.MEMBERS_READ],
    annotations: { readOnlyHint: true },
  })
}

export function MembersChangeRoleTool() {
  return Tool({
    name: 'change-member-role',
    description:
      'Change the role of a member of a workspace, named by email. Find the email with list-members and ask the person when two members share a name. The owner changes any role but their own; an admin changes members and guests. Nobody becomes the owner this way.',
    inputSchema: changeMemberRoleToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.MEMBERS_WRITE],
    annotations: { destructiveHint: true },
  })
}

export function MembersRemoveTool() {
  return Tool({
    name: 'remove-member',
    description:
      'Remove a member from a workspace, named by email: they lose access and their tasks are no longer assigned to them. Find the email with list-members and ask the person when two members share a name. The owner removes anyone else; an admin removes members and guests. It does not remove the token owner.',
    inputSchema: removeMemberToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.MEMBERS_WRITE],
    annotations: { destructiveHint: true },
  })
}
