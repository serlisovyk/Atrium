import { Injectable } from '@nestjs/common'
import type { McpContext } from '@nestjs/mcp'
import { getMcpUserId } from '@modules/identity/mcp'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { WorkspacesService } from './workspaces.service'
import {
  WorkspacesAuditTool,
  WorkspacesGetTool,
  WorkspacesListTool,
} from './workspaces.tools'
import type { WorkspaceAuditToolInput, WorkspaceToolInput } from './workspaces.types'

@Injectable()
export class WorkspacesMcp {
  constructor(
    private readonly workspacesService: WorkspacesService,
    private readonly workspaceAccessService: WorkspaceAccessService,
  ) {}

  @WorkspacesListTool()
  listMyWorkspaces(_input: object, context: McpContext) {
    return this.workspacesService.list(getMcpUserId(context))
  }

  @WorkspacesGetTool()
  async getWorkspace(input: WorkspaceToolInput, context: McpContext) {
    const membership = await this.findMembership(input.slug, context)

    return this.workspacesService.get(membership)
  }

  @WorkspacesAuditTool()
  async getWorkspaceAudit(input: WorkspaceAuditToolInput, context: McpContext) {
    const { slug, ...query } = input

    const membership = await this.findMembership(slug, context)

    return this.workspacesService.listAudit(membership, query)
  }

  private findMembership(slug: string, context: McpContext) {
    return this.workspaceAccessService.resolveMember(getMcpUserId(context), slug)
  }
}
