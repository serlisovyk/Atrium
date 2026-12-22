import {
  Body,
  Controller,
  Delete,
  Get,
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
import { TaskAttachmentsService } from './task-attachments.service'
import {
  CreateTaskAttachmentRequestDto,
  TaskAttachmentParamsDto,
  TaskAttachmentsParamsDto,
} from './task-attachments.dto'
import {
  TaskAttachmentsCreateDocs,
  TaskAttachmentsDeleteDocs,
  TaskAttachmentsListDocs,
  TaskAttachmentsTagDocs,
} from './task-attachments.swagger'

@TaskAttachmentsTagDocs()
@Controller('workspaces/:slug/projects/:key/tasks/:number/attachments')
export class TaskAttachmentsController {
  constructor(private readonly taskAttachmentsService: TaskAttachmentsService) {}

  @TaskAttachmentsListDocs()
  @WorkspaceMember()
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskAttachmentsParamsDto,
  ) {
    const { key, number } = params

    return this.taskAttachmentsService.list(context, user.id, key, number)
  }

  @TaskAttachmentsCreateDocs()
  @WorkspaceMember()
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskAttachmentsParamsDto,
    @Body() body: CreateTaskAttachmentRequestDto,
  ) {
    const { key, number } = params

    return this.taskAttachmentsService.add(context, user.id, key, number, body)
  }

  @TaskAttachmentsDeleteDocs()
  @WorkspaceMember()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':attachmentId')
  remove(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskAttachmentParamsDto,
  ) {
    const { key, number, attachmentId } = params

    return this.taskAttachmentsService.remove(
      context,
      user.id,
      key,
      number,
      attachmentId,
    )
  }
}
