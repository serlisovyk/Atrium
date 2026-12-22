import { Injectable } from '@nestjs/common'
import type { McpContext } from '@nestjs/mcp'
import { getMcpUserId } from '@modules/identity/mcp'
import {
  ProjectAccessService,
  type ProjectToolInput,
} from '@modules/tracker/projects/access'
import {
  WORKSPACE_EDITOR_ROLES,
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { StatusesRemovalService } from './statuses-removal.service'
import { StatusesService } from './statuses.service'
import {
  StatusesCreateTool,
  StatusesDeleteTool,
  StatusesListTool,
  StatusesReorderTool,
  StatusesUpdateTool,
} from './statuses.tools'
import type {
  CreateStatusToolInput,
  DeleteStatusToolInput,
  ReorderStatusToolInput,
  UpdateStatusToolInput,
} from './statuses.types'

@Injectable()
export class StatusesMcp {
  constructor(
    private readonly statusesService: StatusesService,
    private readonly statusesRemovalService: StatusesRemovalService,
    private readonly projectAccessService: ProjectAccessService,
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

  @StatusesUpdateTool()
  async updateStatus(input: UpdateStatusToolInput, mcpContext: McpContext) {
    const { slug, key, status, ...changes } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.resolveEditor(userId, slug)

    const projectId = await this.findProjectId(context, userId, key)

    const { id } = await this.statusesService.findByName(projectId, status)

    return this.statusesService.change(context, userId, key, id, changes)
  }

  @StatusesReorderTool()
  async reorderStatus(input: ReorderStatusToolInput, mcpContext: McpContext) {
    const { slug, key, status, after } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.resolveEditor(userId, slug)

    const projectId = await this.findProjectId(context, userId, key)

    const { id } = await this.statusesService.findByName(projectId, status)

    const afterId = await this.findOptionalId(projectId, after)

    return this.statusesService.move(context, userId, key, id, {
      afterId: afterId ?? null,
    })
  }

  @StatusesDeleteTool()
  async deleteStatus(input: DeleteStatusToolInput, mcpContext: McpContext) {
    const { slug, key, status, moveTo } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.resolveEditor(userId, slug)

    const projectId = await this.findProjectId(context, userId, key)

    const { id } = await this.statusesService.findByName(projectId, status)

    const moveToId = await this.findOptionalId(projectId, moveTo)

    await this.statusesRemovalService.remove(context, userId, key, id, moveToId)
  }

  private async findProjectId(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<string> {
    const { id } = await this.projectAccessService.findForWrite(context, userId, key)

    return id
  }

  private async findOptionalId(
    projectId: string,
    name: string | undefined,
  ): Promise<string | undefined> {
    if (name === undefined) return undefined

    const { id } = await this.statusesService.findByName(projectId, name)

    return id
  }

  private resolveEditor(userId: string, slug: string): Promise<WorkspaceContext> {
    return this.workspaceAccessService.resolveMember(userId, slug, [
      ...WORKSPACE_EDITOR_ROLES,
    ])
  }
}
