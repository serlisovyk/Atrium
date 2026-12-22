import { Injectable } from '@nestjs/common'
import type { McpContext } from '@nestjs/mcp'
import { getMcpUserId } from '@modules/identity/mcp'
import type { ProjectToolInput } from '@modules/tracker/projects/access'
import {
  WORKSPACE_EDITOR_ROLES,
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { StatusesService } from './statuses.service'
import { StatusesCreateTool, StatusesListTool } from './statuses.tools'
import type { CreateStatusToolInput } from './statuses.types'

@Injectable()
export class StatusesMcp {
  constructor(
    private readonly statusesService: StatusesService,
    private readonly workspaceAccessService: WorkspaceAccessService,
  ) {}

  @StatusesListTool()
  async listStatuses(input: ProjectToolInput, mcpContext: McpContext) {
    const { slug, key } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.workspaceAccessService.resolveMember(userId, slug)

    return this.statusesService.list(context, userId, key)
  }

  @StatusesCreateTool()
  async createStatus(input: CreateStatusToolInput, mcpContext: McpContext) {
    const { slug, key, ...request } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.resolveEditor(userId, slug)

    return this.statusesService.create(context, userId, key, request)
  }

  private resolveEditor(userId: string, slug: string): Promise<WorkspaceContext> {
    return this.workspaceAccessService.resolveMember(userId, slug, [
      ...WORKSPACE_EDITOR_ROLES,
    ])
  }
}
