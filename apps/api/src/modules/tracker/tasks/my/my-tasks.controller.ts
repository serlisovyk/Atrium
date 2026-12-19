import { Controller, Get } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { TasksTagDocs } from '../tasks.swagger'
import { MyTasksService } from './my-tasks.service'
import { MyTasksReadDocs } from './my-tasks.swagger'

@TasksTagDocs()
@Controller('workspaces/:slug/my-tasks')
export class MyTasksController {
  constructor(private readonly myTasksService: MyTasksService) {}

  @MyTasksReadDocs()
  @WorkspaceMember()
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
  ) {
    return this.myTasksService.list(context, user.id)
  }
}
