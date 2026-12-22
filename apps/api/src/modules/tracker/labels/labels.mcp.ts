import { Injectable } from '@nestjs/common'
import type { McpContext } from '@nestjs/mcp'
import { getMcpUserId } from '@modules/identity/mcp'
import type { ProjectToolInput } from '@modules/tracker/projects/access'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { LabelsService } from './labels.service'
import { LabelsListTool } from './labels.tools'

@Injectable()
export class LabelsMcp {
  constructor(
    private readonly labelsService: LabelsService,
    private readonly workspaceAccessService: WorkspaceAccessService,
  ) {}

  @LabelsListTool()
  async listLabels(input: ProjectToolInput, mcpContext: McpContext) {
    const { slug, key } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.workspaceAccessService.resolveMember(userId, slug)

    return this.labelsService.list(context, userId, key)
  }
}
