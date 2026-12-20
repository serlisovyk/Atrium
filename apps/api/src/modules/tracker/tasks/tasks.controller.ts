import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { TasksMoveService } from './tasks-move.service'
import { TasksReadService } from './tasks-read.service'
import { TasksService } from './tasks.service'
import {
  CreateTaskRequestDto,
  MoveTaskRequestDto,
  TaskParamsDto,
  TasksParamsDto,
  TasksQueryDto,
  UpdateTaskRequestDto,
} from './tasks.dto'
import {
  TasksCreateDocs,
  TasksDeleteDocs,
  TasksListDocs,
  TasksMoveDocs,
  TasksOpenDocs,
  TasksTagDocs,
  TasksUpdateDocs,
} from './tasks.swagger'
import { TASK_EDITOR_ROLES } from './tasks.constants'
import { TaskTrashService } from './trash'

@TasksTagDocs()
@Controller('workspaces/:slug/projects/:key/tasks')
export class TasksController {
  constructor(
    private readonly tasksService: TasksService,
    private readonly tasksReadService: TasksReadService,
    private readonly tasksMoveService: TasksMoveService,
    private readonly taskTrashService: TaskTrashService,
  ) {}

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
    @Query() query: TasksQueryDto,
  ) {
    return this.tasksReadService.list(context, user.id, key, query)
  }

  @TasksOpenDocs()
  @WorkspaceMember()
  @Get(':number')
  open(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskParamsDto,
  ) {
    const { key, number } = params

    return this.tasksReadService.open(context, user.id, key, number)
  }

  @TasksUpdateDocs()
  @WorkspaceMember()
  @Patch(':number')
  update(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskParamsDto,
    @Body() body: UpdateTaskRequestDto,
  ) {
    const { key, number } = params

    return this.tasksService.change(context, user.id, key, number, body)
  }

  @TasksMoveDocs()
  @WorkspaceMember()
  @HttpCode(HttpStatus.OK)
  @Post(':number/move')
  move(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskParamsDto,
    @Body() body: MoveTaskRequestDto,
  ) {
    const { key, number } = params

    return this.tasksMoveService.move(context, user.id, key, number, body)
  }

  @TasksDeleteDocs()
  @WorkspaceMember(...TASK_EDITOR_ROLES)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':number')
  remove(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskParamsDto,
  ) {
    const { key, number } = params

    return this.taskTrashService.trash(context, user.id, key, number)
  }
}
