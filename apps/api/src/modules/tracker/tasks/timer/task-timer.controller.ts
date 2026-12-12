import {
  Body,
  Controller,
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
import { TaskTimerService } from './task-timer.service'
import { StartTimerRequestDto, TaskTimerParamsDto } from './task-timer.dto'
import {
  TaskTimerCurrentDocs,
  TaskTimerStartDocs,
  TaskTimerStopDocs,
  TaskTimerTagDocs,
} from './task-timer.swagger'

@TaskTimerTagDocs()
@Controller()
export class TaskTimerController {
  constructor(private readonly taskTimerService: TaskTimerService) {}

  @TaskTimerCurrentDocs()
  @Get('timer')
  current(@CurrentUser() user: AuthUser) {
    return this.taskTimerService.current(user.id)
  }

  @TaskTimerStopDocs()
  @HttpCode(HttpStatus.OK)
  @Post('timer/stop')
  stop(@CurrentUser() user: AuthUser) {
    return this.taskTimerService.stop(user.id)
  }

  @TaskTimerStartDocs()
  @WorkspaceMember()
  @HttpCode(HttpStatus.OK)
  @Post('workspaces/:slug/projects/:key/tasks/:number/timer')
  start(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: TaskTimerParamsDto,
    @Body() body: StartTimerRequestDto,
  ) {
    const { key, number } = params

    return this.taskTimerService.start(context, user.id, key, number, body)
  }
}
