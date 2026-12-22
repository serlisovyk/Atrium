import { Injectable, NotFoundException } from '@nestjs/common'
import type { McpContext } from '@nestjs/mcp'
import { getMcpUserId } from '@modules/identity/mcp'
import {
  MEMBER_NOT_FOUND_MESSAGE,
  WORKSPACE_EDITOR_ROLES,
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import type { ProjectToolInput } from '../projects.types'
import { ProjectGuestsService } from './project-guests.service'
import {
  ProjectGuestsAddTool,
  ProjectGuestsListTool,
  ProjectGuestsRemoveTool,
} from './project-guests.tools'
import type { ProjectGuestToolInput } from './project-guests.types'

@Injectable()
export class ProjectGuestsMcp {
  constructor(
    private readonly projectGuestsService: ProjectGuestsService,
    private readonly workspaceAccessService: WorkspaceAccessService,
  ) {}

  @ProjectGuestsListTool()
  async listProjectGuests(input: ProjectToolInput, mcpContext: McpContext) {
    const { slug, key } = input

    const context = await this.resolveEditor(getMcpUserId(mcpContext), slug)

    return this.projectGuestsService.list(context, key)
  }

  @ProjectGuestsAddTool()
  async addProjectGuest(input: ProjectGuestToolInput, mcpContext: McpContext) {
    const { slug, key, email } = input
    const actorId = getMcpUserId(mcpContext)

    const context = await this.resolveEditor(actorId, slug)

    const userId = await this.findMemberId(context, email)

    return this.projectGuestsService.add(context, actorId, key, { userId })
  }

  @ProjectGuestsRemoveTool()
  async removeProjectGuest(input: ProjectGuestToolInput, mcpContext: McpContext) {
    const { slug, key, email } = input
    const actorId = getMcpUserId(mcpContext)

    const context = await this.resolveEditor(actorId, slug)

    const userId = await this.findMemberId(context, email)

    await this.projectGuestsService.remove(context, actorId, key, userId)
  }

  private resolveEditor(userId: string, slug: string): Promise<WorkspaceContext> {
    return this.workspaceAccessService.resolveMember(userId, slug, [
      ...WORKSPACE_EDITOR_ROLES,
    ])
  }

  private async findMemberId(
    { workspace }: WorkspaceContext,
    email: string,
  ): Promise<string> {
    const userId = await this.workspaceAccessService.findMemberIdByEmail(
      workspace.id,
      email,
    )

    if (!userId) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

    return userId
  }
}
