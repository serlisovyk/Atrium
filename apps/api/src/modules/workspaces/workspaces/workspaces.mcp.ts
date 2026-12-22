import { Injectable } from '@nestjs/common'
import type { McpContext } from '@nestjs/mcp'
import { getMcpUserId } from '@modules/identity/mcp'
import {
  WORKSPACE_EDITOR_ROLES,
  WorkspaceAccessService,
} from '@modules/workspaces/access'
import { WorkspacesCreateService } from './workspaces-create.service'
import { WorkspacesService } from './workspaces.service'
import {
  WorkspacesAuditTool,
  WorkspacesCreateTool,
  WorkspacesGetTool,
  WorkspacesListTool,
  WorkspacesUpdateTool,
} from './workspaces.tools'
import type {
  CreateWorkspaceToolInput,
  UpdateWorkspaceToolInput,
  WorkspaceAuditToolInput,
  WorkspaceToolInput,
} from './workspaces.types'

@Injectable()
export class WorkspacesMcp {
  constructor(
    private readonly workspacesService: WorkspacesService,
    private readonly workspacesCreateService: WorkspacesCreateService,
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

  @WorkspacesCreateTool()
  createWorkspace(request: CreateWorkspaceToolInput, context: McpContext) {
    return this.workspacesCreateService.create(getMcpUserId(context), request)
  }

  @WorkspacesUpdateTool()
  async updateWorkspace(input: UpdateWorkspaceToolInput, context: McpContext) {
    const { slug, changes } = input

    const userId = getMcpUserId(context)

    const membership = await this.workspaceAccessService.resolveMember(
      userId,
      slug,
      [...WORKSPACE_EDITOR_ROLES],
    )

    return this.workspacesService.change(userId, membership, changes)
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
