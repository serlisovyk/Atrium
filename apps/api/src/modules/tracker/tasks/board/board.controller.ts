import { Controller, Get, Param } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { CurrentWorkspace, WorkspaceMember } from '@modules/workspaces/workspaces'
import { TasksService } from '../tasks.service'
import { TasksParamsDto } from '../tasks.dto'
import { BoardReadDocs, TasksTagDocs } from '../tasks.swagger'

@TasksTagDocs()
@Controller('workspaces/:slug/projects/:key/board')
export class BoardController {
  constructor(private readonly tasksService: TasksService) {}

  @BoardReadDocs()
  @WorkspaceMember()
  @Get()
  read(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: TasksParamsDto,
  ) {
    return this.tasksService.board(context, user.id, key)
  }
}
