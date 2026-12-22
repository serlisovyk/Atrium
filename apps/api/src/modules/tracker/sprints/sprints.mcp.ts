import { Injectable } from '@nestjs/common'
import type { McpContext } from '@nestjs/mcp'
import { getMcpUserId } from '@modules/identity/mcp'
import type { ProjectToolInput } from '@modules/tracker/projects/access'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { SprintsService } from './sprints.service'
import { SprintsListTool } from './sprints.tools'

@Injectable()
export class SprintsMcp {
  constructor(
    private readonly sprintsService: SprintsService,
    private readonly workspaceAccessService: WorkspaceAccessService,
  ) {}

  @SprintsListTool()
  async listSprints(input: ProjectToolInput, mcpContext: McpContext) {
    const { slug, key } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.workspaceAccessService.resolveMember(userId, slug)

    return this.sprintsService.list(context, userId, key)
  }
}
