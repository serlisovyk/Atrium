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
    @Param() params: TaskCommentsParamsDto,
    @Query() query: TaskCommentsQueryDto,
  ) {
    const { key, number } = params

    return this.taskCommentsService.list(context, user.id, key, number, query)
  }

  @TaskCommentsCreateDocs()
  @WorkspaceMember()
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskCommentsParamsDto,
    @Body() body: TaskCommentRequestDto,
  ) {
    const { key, number } = params

    return this.taskCommentsService.create(context, user.id, key, number, body)
  }

  @TaskCommentsUpdateDocs()
  @WorkspaceMember()
  @Patch(':commentId')
  update(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskCommentParamsDto,
    @Body() body: TaskCommentRequestDto,
  ) {
    const { key, number, commentId } = params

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
    @Param() params: TaskCommentParamsDto,
  ) {
    const { key, number, commentId } = params

    return this.taskCommentsService.remove(context, user.id, key, number, commentId)
  }
}
