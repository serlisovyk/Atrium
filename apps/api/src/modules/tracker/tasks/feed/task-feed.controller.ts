import { Controller, Get, Param, Query } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/workspaces'
import { TaskFeedService } from './task-feed.service'
import { TaskFeedParamsDto, TaskFeedQueryDto } from './task-feed.dto'
import { TaskFeedListDocs, TaskFeedTagDocs } from './task-feed.swagger'

@TaskFeedTagDocs()
@Controller('workspaces/:slug/projects/:key/tasks/:number/feed')
export class TaskFeedController {
  constructor(private readonly taskFeedService: TaskFeedService) {}

  @TaskFeedListDocs()
  @WorkspaceMember()
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key, number }: TaskFeedParamsDto,
    @Query() query: TaskFeedQueryDto,
  ) {
    return this.taskFeedService.list(context, user.id, key, number, query)
  }
}
