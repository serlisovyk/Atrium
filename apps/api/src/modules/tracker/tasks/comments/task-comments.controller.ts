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
import type { WorkspaceContext } from '@modules/workspaces/access'
import { CurrentWorkspace, WorkspaceMember } from '@modules/workspaces/workspaces'
import { TaskCommentsService } from './task-comments.service'
import {
  TaskCommentParamsDto,
  TaskCommentRequestDto,
  TaskCommentsParamsDto,
  TaskCommentsQueryDto,
} from './task-comments.dto'
import {
  TaskCommentsCreateDocs,
  TaskCommentsDeleteDocs,
  TaskCommentsListDocs,
  TaskCommentsTagDocs,
  TaskCommentsUpdateDocs,
} from './task-comments.swagger'

@TaskCommentsTagDocs()
@Controller('workspaces/:slug/projects/:key/tasks/:number/comments')
export class TaskCommentsController {
  constructor(private readonly taskCommentsService: TaskCommentsService) {}

  @TaskCommentsListDocs()
  @WorkspaceMember()
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key, number }: TaskCommentsParamsDto,
    @Query() query: TaskCommentsQueryDto,
  ) {
    return this.taskCommentsService.list(context, user.id, key, number, query)
  }

  @TaskCommentsCreateDocs()
  @WorkspaceMember()
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key, number }: TaskCommentsParamsDto,
    @Body() body: TaskCommentRequestDto,
  ) {
    return this.taskCommentsService.create(context, user.id, key, number, body)
  }

  @TaskCommentsUpdateDocs()
  @WorkspaceMember()
  @Patch(':commentId')
  update(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key, number, commentId }: TaskCommentParamsDto,
    @Body() body: TaskCommentRequestDto,
  ) {
    return this.taskCommentsService.update(
      context,
      user.id,
      key,
      number,
      commentId,
      body,
    )
  }

  @TaskCommentsDeleteDocs()
  @WorkspaceMember()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':commentId')
  remove(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key, number, commentId }: TaskCommentParamsDto,
  ) {
    return this.taskCommentsService.remove(context, user.id, key, number, commentId)
  }
}
