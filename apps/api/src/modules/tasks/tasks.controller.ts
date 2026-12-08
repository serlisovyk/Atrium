import { Controller, Get, Param } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces'
import { TaskParamsDto, TasksParamsDto } from './tasks.dto'
import { TasksService } from './tasks.service'
import { TasksListDocs, TasksOpenDocs, TasksTagDocs } from './tasks.swagger'

@TasksTagDocs()
@Controller('workspaces/:slug/projects/:key/tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @TasksListDocs()
  @WorkspaceMember()
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: TasksParamsDto,
  ) {
    return this.tasksService.list(context, user.id, key)
  }

  @TasksOpenDocs()
  @WorkspaceMember()
  @Get(':number')
  open(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key, number }: TaskParamsDto,
  ) {
    return this.tasksService.open(context, user.id, key, number)
  }
}
