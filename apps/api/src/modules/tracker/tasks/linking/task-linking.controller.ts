import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { TaskLinkingService } from './task-linking.service'
import {
  CreateTaskLinkRequestDto,
  TaskLinkParamsDto,
  TaskLinksParamsDto,
} from './task-linking.dto'
import {
  TaskLinkingCreateDocs,
  TaskLinkingDeleteDocs,
  TaskLinkingTagDocs,
} from './task-linking.swagger'

@TaskLinkingTagDocs()
@Controller('workspaces/:slug/projects/:key/tasks/:number/links')
export class TaskLinkingController {
  constructor(private readonly taskLinkingService: TaskLinkingService) {}

  @TaskLinkingCreateDocs()
  @WorkspaceMember()
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskLinksParamsDto,
    @Body() body: CreateTaskLinkRequestDto,
  ) {
    const { key, number } = params

    return this.taskLinkingService.create(context, user.id, key, number, body)
  }

  @TaskLinkingDeleteDocs()
  @WorkspaceMember()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':linkId')
  remove(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskLinkParamsDto,
  ) {
    const { key, number, linkId } = params

    return this.taskLinkingService.remove(context, user.id, key, number, linkId)
  }
}
