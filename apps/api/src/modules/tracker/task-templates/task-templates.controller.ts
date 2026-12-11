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
} from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { TaskTemplatesService } from './task-templates.service'
import {
  CreateTaskFromTemplateRequestDto,
  CreateTaskTemplateRequestDto,
  TaskTemplateParamsDto,
  TaskTemplatesParamsDto,
  UpdateTaskTemplateRequestDto,
} from './task-templates.dto'
import {
  TaskTemplatesCreateDocs,
  TaskTemplatesCreateTaskDocs,
  TaskTemplatesDeleteDocs,
  TaskTemplatesListDocs,
  TaskTemplatesTagDocs,
  TaskTemplatesUpdateDocs,
} from './task-templates.swagger'
import {
  TASK_TEMPLATE_CREATOR_ROLES,
  TASK_TEMPLATE_MANAGER_ROLES,
} from './task-templates.constants'

@TaskTemplatesTagDocs()
@Controller('workspaces/:slug/projects/:key/task-templates')
export class TaskTemplatesController {
  constructor(private readonly taskTemplatesService: TaskTemplatesService) {}

  @TaskTemplatesListDocs()
  @WorkspaceMember()
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: TaskTemplatesParamsDto,
  ) {
    return this.taskTemplatesService.list(context, user.id, key)
  }

  @TaskTemplatesCreateDocs()
  @WorkspaceMember(...TASK_TEMPLATE_MANAGER_ROLES)
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: TaskTemplatesParamsDto,
    @Body() body: CreateTaskTemplateRequestDto,
  ) {
    return this.taskTemplatesService.create(context, user.id, key, body)
  }

  @TaskTemplatesUpdateDocs()
  @WorkspaceMember(...TASK_TEMPLATE_MANAGER_ROLES)
  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskTemplateParamsDto,
    @Body() body: UpdateTaskTemplateRequestDto,
  ) {
    const { key, id } = params

    return this.taskTemplatesService.update(context, user.id, key, id, body)
  }

  @TaskTemplatesDeleteDocs()
  @WorkspaceMember(...TASK_TEMPLATE_MANAGER_ROLES)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  remove(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskTemplateParamsDto,
  ) {
    const { key, id } = params

    return this.taskTemplatesService.remove(context, user.id, key, id)
  }

  @TaskTemplatesCreateTaskDocs()
  @WorkspaceMember(...TASK_TEMPLATE_CREATOR_ROLES)
  @Post(':id/tasks')
  createTask(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskTemplateParamsDto,
    @Body() body: CreateTaskFromTemplateRequestDto,
  ) {
    const { key, id } = params

    return this.taskTemplatesService.createTask(context, user.id, key, id, body)
  }
}
