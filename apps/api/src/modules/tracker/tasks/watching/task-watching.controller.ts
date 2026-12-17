import { Controller, Delete, HttpCode, HttpStatus, Param, Put } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { TaskWatchingService } from './task-watching.service'
import { TaskWatchParamsDto } from './task-watching.dto'
import {
  TaskWatchingTagDocs,
  TaskWatchingUnwatchDocs,
  TaskWatchingWatchDocs,
} from './task-watching.swagger'

@TaskWatchingTagDocs()
@Controller('workspaces/:slug/projects/:key/tasks/:number/watch')
export class TaskWatchingController {
  constructor(private readonly taskWatchingService: TaskWatchingService) {}

  @TaskWatchingWatchDocs()
  @WorkspaceMember()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Put()
  watch(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskWatchParamsDto,
  ) {
    const { key, number } = params

    return this.taskWatchingService.watch(context, user.id, key, number)
  }

  @TaskWatchingUnwatchDocs()
  @WorkspaceMember()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete()
  unwatch(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskWatchParamsDto,
  ) {
    const { key, number } = params

    return this.taskWatchingService.unwatch(context, user.id, key, number)
  }
}
