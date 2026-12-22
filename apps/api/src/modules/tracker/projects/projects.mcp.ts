import { Injectable } from '@nestjs/common'
import type { McpContext } from '@nestjs/mcp'
import { getMcpUserId } from '@modules/identity/mcp'
import {
  WORKSPACE_EDITOR_ROLES,
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { ProjectsArchiveService } from './projects-archive.service'
import { ProjectsService } from './projects.service'
import {
  ProjectsArchiveTool,
  ProjectsCreateTool,
  ProjectsGetTool,
  ProjectsListTool,
  ProjectsRestoreTool,
  ProjectsUpdateTool,
} from './projects.tools'
import type {
  CreateProjectToolInput,
  ListProjectsToolInput,
  UpdateProjectToolInput,
} from './projects.types'
import type { ProjectToolInput } from './access'

@Injectable()
export class ProjectsMcp {
  constructor(
    private readonly projectsService: ProjectsService,
    private readonly projectsArchiveService: ProjectsArchiveService,
    private readonly workspaceAccessService: WorkspaceAccessService,
  ) {}

  @ProjectsListTool()
  async listProjects({ slug }: ListProjectsToolInput, mcpContext: McpContext) {
    const userId = getMcpUserId(mcpContext)

    const context = await this.workspaceAccessService.resolveMember(userId, slug)

    return this.projectsService.list(context, userId)
  }

  @ProjectsGetTool()
  async getProject(input: ProjectToolInput, mcpContext: McpContext) {
    const { slug, key } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.workspaceAccessService.resolveMember(userId, slug)

    return this.projectsService.open(context, userId, key)
  }

  @ProjectsCreateTool()
  async createProject(input: CreateProjectToolInput, mcpContext: McpContext) {
    const { slug, ...request } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.resolveEditor(userId, slug)

    return this.projectsService.create(context, userId, request)
  }

  @ProjectsUpdateTool()
  async updateProject(input: UpdateProjectToolInput, mcpContext: McpContext) {
    const { slug, key, ...changes } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.resolveEditor(userId, slug)

    return this.projectsService.change(context, userId, key, changes)
  }

  @ProjectsArchiveTool()
  async archiveProject(input: ProjectToolInput, mcpContext: McpContext) {
    const { slug, key } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.resolveEditor(userId, slug)

    return this.projectsArchiveService.archive(context, userId, key)
  }

  @ProjectsRestoreTool()
  async restoreProject(input: ProjectToolInput, mcpContext: McpContext) {
    const { slug, key } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.resolveEditor(userId, slug)

    return this.projectsArchiveService.restore(context, userId, key)
  }

  private resolveEditor(userId: string, slug: string): Promise<WorkspaceContext> {
    return this.workspaceAccessService.resolveMember(userId, slug, [
      ...WORKSPACE_EDITOR_ROLES,
    ])
  }
}
