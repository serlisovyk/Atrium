import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { TaskParamsDto, TasksParamsDto } from '../tasks.dto'
import { TaskTrashService } from './task-trash.service'
import { TaskTrashQueryDto } from './task-trash.dto'
import {
  TaskTrashDeleteAllDocs,
  TaskTrashDeleteDocs,
  TaskTrashListDocs,
  TaskTrashRestoreDocs,
  TaskTrashTagDocs,
} from './task-trash.swagger'
import { TASK_TRASH_PURGE_ROLES } from './task-trash.constants'

@TaskTrashTagDocs()
@Controller('workspaces/:slug/projects/:key')
export class TaskTrashController {
  constructor(private readonly taskTrashService: TaskTrashService) {}

  @TaskTrashListDocs()
  @WorkspaceMember()
  @Get('trash')
  list(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: TasksParamsDto,
    @Query() query: TaskTrashQueryDto,
  ) {
    return this.taskTrashService.list(context, user.id, key, query)
  }

  @TaskTrashRestoreDocs()
  @WorkspaceMember()
  @HttpCode(HttpStatus.OK)
  @Post('tasks/:number/restore')
  restore(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskParamsDto,
  ) {
    const { key, number } = params

    return this.taskTrashService.restore(context, user.id, key, number)
  }

  @TaskTrashDeleteDocs()
  @WorkspaceMember(...TASK_TRASH_PURGE_ROLES)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete('trash/:number')
  remove(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskParamsDto,
  ) {
    const { key, number } = params

    return this.taskTrashService.removeOne(context, user.id, key, number)
  }

  @TaskTrashDeleteAllDocs()
  @WorkspaceMember(...TASK_TRASH_PURGE_ROLES)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete('trash')
  removeAll(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: TasksParamsDto,
  ) {
    return this.taskTrashService.removeAll(context, user.id, key)
  }
}
