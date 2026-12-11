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
import { TaskTimeEntriesService } from './task-time-entries.service'
import {
  CreateTimeEntryRequestDto,
  TaskTimeEntriesParamsDto,
  TaskTimeEntryParamsDto,
  UpdateTimeEntryRequestDto,
} from './task-time-entries.dto'
import {
  TaskTimeEntriesCreateDocs,
  TaskTimeEntriesDeleteDocs,
  TaskTimeEntriesListDocs,
  TaskTimeEntriesTagDocs,
  TaskTimeEntriesUpdateDocs,
} from './task-time-entries.swagger'

@TaskTimeEntriesTagDocs()
@Controller('workspaces/:slug/projects/:key/tasks/:number/time-entries')
export class TaskTimeEntriesController {
  constructor(private readonly taskTimeEntriesService: TaskTimeEntriesService) {}

  @TaskTimeEntriesListDocs()
  @WorkspaceMember()
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskTimeEntriesParamsDto,
  ) {
    const { key, number } = params

    return this.taskTimeEntriesService.list(context, user.id, key, number)
  }

  @TaskTimeEntriesCreateDocs()
  @WorkspaceMember()
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskTimeEntriesParamsDto,
    @Body() body: CreateTimeEntryRequestDto,
  ) {
    const { key, number } = params

    return this.taskTimeEntriesService.create(context, user.id, key, number, body)
  }

  @TaskTimeEntriesUpdateDocs()
  @WorkspaceMember()
  @Patch(':entryId')
  update(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskTimeEntryParamsDto,
    @Body() body: UpdateTimeEntryRequestDto,
  ) {
    const { key, number, entryId } = params

    return this.taskTimeEntriesService.update(
      context,
      user.id,
      key,
      number,
      entryId,
      body,
    )
  }

  @TaskTimeEntriesDeleteDocs()
  @WorkspaceMember()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':entryId')
  remove(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskTimeEntryParamsDto,
  ) {
    const { key, number, entryId } = params

    return this.taskTimeEntriesService.remove(context, user.id, key, number, entryId)
  }
}
