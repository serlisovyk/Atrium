import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { McpContext } from '@nestjs/mcp'
import { getMcpUserId } from '@modules/identity/mcp'
import {
  WORKSPACE_EDITOR_ROLES,
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { getEnv, type AppEnv } from '@common/config'
import { InvitesService } from './invites.service'
import {
  InvitesCreateTool,
  InvitesListTool,
  InvitesRevokeTool,
} from './invites.tools'
import { toInviteUrl } from './invites.utils'
import type {
  CreateInviteToolInput,
  ListInvitesToolInput,
  RevokeInviteToolInput,
} from './invites.types'

@Injectable()
export class InvitesMcp {
  private readonly webUrl: string

  constructor(
    private readonly invitesService: InvitesService,
    private readonly workspaceAccessService: WorkspaceAccessService,
    configService: ConfigService<AppEnv, true>,
  ) {
    this.webUrl = getEnv(configService, 'app.webUrl')
  }

  @InvitesListTool()
  async listInvites(input: ListInvitesToolInput, mcpContext: McpContext) {
    const { slug, ...query } = input

    const context = await this.resolveEditor(getMcpUserId(mcpContext), slug)

    return this.invitesService.list(context, query)
  }

  @InvitesCreateTool()
  async createInvite(input: CreateInviteToolInput, mcpContext: McpContext) {
    const { slug, ...request } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.resolveEditor(userId, slug)

    const { invite, token } = await this.invitesService.create(
      context,
      userId,
      request,
    )

    return { invite, link: toInviteUrl(this.webUrl, token) }
  }

  @InvitesRevokeTool()
  async revokeInvite(input: RevokeInviteToolInput, mcpContext: McpContext) {
    const { slug, id } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.resolveEditor(userId, slug)

    await this.invitesService.revoke(context, userId, id)
  }

  private resolveEditor(userId: string, slug: string): Promise<WorkspaceContext> {
    return this.workspaceAccessService.resolveMember(userId, slug, [
      ...WORKSPACE_EDITOR_ROLES,
    ])
  }
}
