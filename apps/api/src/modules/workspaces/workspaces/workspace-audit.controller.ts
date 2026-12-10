import { Controller, Get, Query } from '@nestjs/common'
import { AuditEventsQueryDto } from '@modules/audit'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { WorkspacesService } from './workspaces.service'
import { CurrentWorkspace } from './current-workspace.decorator'
import { WorkspaceMember } from './workspace-member.decorator'
import { WorkspacesAuditDocs, WorkspacesTagDocs } from './workspaces.swagger'

@WorkspacesTagDocs()
@Controller('workspaces/:slug/audit')
export class WorkspaceAuditController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @WorkspacesAuditDocs()
  @WorkspaceMember()
  @Get()
  list(
    @CurrentWorkspace() context: WorkspaceContext,
    @Query() query: AuditEventsQueryDto,
  ) {
    return this.workspacesService.listAudit(context, query)
  }
}
