import { ForbiddenException, Injectable } from '@nestjs/common'
import type { McpContext } from '@nestjs/mcp'
import { getMcpUserId } from '@modules/identity/mcp'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { MembersRoleService } from './members-role.service'
import { MembersService } from './members.service'
import {
  MembersChangeRoleTool,
  MembersListTool,
  MembersRemoveTool,
} from './members.tools'
import { LEAVE_THROUGH_MCP_MESSAGE } from './members.constants'
import type {
  ChangeMemberRoleToolInput,
  ListMembersToolInput,
  RemoveMemberToolInput,
} from './members.types'

@Injectable()
export class MembersMcp {
  constructor(
    private readonly membersService: MembersService,
    private readonly membersRoleService: MembersRoleService,
    private readonly workspaceAccessService: WorkspaceAccessService,
  ) {}

  @MembersListTool()
  async listMembers({ slug }: ListMembersToolInput, mcpContext: McpContext) {
    const userId = getMcpUserId(mcpContext)

    const context = await this.workspaceAccessService.resolveMember(userId, slug)

    return this.membersService.list(context)
  }

  @MembersChangeRoleTool()
  async changeMemberRole(input: ChangeMemberRoleToolInput, mcpContext: McpContext) {
    const { slug, email, role } = input
    const actorId = getMcpUserId(mcpContext)

    const context = await this.workspaceAccessService.resolveMember(actorId, slug)

    const userId = await this.workspaceAccessService.resolveMemberIdByEmail(
      context.workspace.id,
      email,
    )

    return this.membersRoleService.changeRole(context, actorId, userId, { role })
  }

  @MembersRemoveTool()
  async removeMember(input: RemoveMemberToolInput, mcpContext: McpContext) {
    const { slug, email } = input
    const actorId = getMcpUserId(mcpContext)

    const context = await this.workspaceAccessService.resolveMember(actorId, slug)

    const userId = await this.workspaceAccessService.resolveMemberIdByEmail(
      context.workspace.id,
      email,
    )

    if (userId === actorId) {
      throw new ForbiddenException(LEAVE_THROUGH_MCP_MESSAGE)
    }

    await this.membersService.removeMember(context, actorId, userId)
  }
}
