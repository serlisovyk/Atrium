import { Controller, Get, Param } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces'
import { StatusesParamsDto } from './statuses.dto'
import { StatusesService } from './statuses.service'
import { StatusesListDocs, StatusesTagDocs } from './statuses.swagger'

@StatusesTagDocs()
@Controller('workspaces/:slug/projects/:key/statuses')
export class StatusesController {
  constructor(private readonly statusesService: StatusesService) {}

  @StatusesListDocs()
  @WorkspaceMember()
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: StatusesParamsDto,
  ) {
    return this.statusesService.list(context, user.id, key)
  }
}
