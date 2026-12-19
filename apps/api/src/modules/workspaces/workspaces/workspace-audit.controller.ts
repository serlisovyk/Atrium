import { Controller, Get, Query } from '@nestjs/common'
import { AuditEventsQueryDto } from '@modules/platform/audit'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { WorkspacesService } from './workspaces.service'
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
