import { Body, Controller, Get, Param, Post } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces'
import { TASK_EDITOR_ROLES } from './tasks.constants'
import { CreateTaskRequestDto, TaskParamsDto, TasksParamsDto } from './tasks.dto'
import { TasksService } from './tasks.service'
import {
  TasksCreateDocs,
  TasksListDocs,
  TasksOpenDocs,
  TasksTagDocs,
} from './tasks.swagger'

@TasksTagDocs()
@Controller('workspaces/:slug/projects/:key/tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @TasksCreateDocs()
  @WorkspaceMember(...TASK_EDITOR_ROLES)
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: TasksParamsDto,
    @Body() body: CreateTaskRequestDto,
  ) {
    return this.tasksService.create(context, user.id, key, body)
  }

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
