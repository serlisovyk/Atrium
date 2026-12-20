import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import type {
  StartTimerRequest,
  StartTimerResponse,
  StopTimerResponse,
  TimerResponse,
} from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TaskTimersService } from '@modules/tracker/task-timers'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { TasksReadService } from '../tasks-read.service'
import { canMoveTask } from '../tasks-access.utils'
import {
  TIMER_FORBIDDEN_MESSAGE,
  TIMER_NOT_FOUND_MESSAGE,
} from './task-timer.constants'

@Injectable()
export class TaskTimerService {
  constructor(
    private readonly projectAccessService: ProjectAccessService,
    private readonly tasksReadService: TasksReadService,
    private readonly taskTimersService: TaskTimersService,
  ) {}

  async current(userId: string): Promise<TimerResponse> {
    const timer = await this.taskTimersService.findCurrent(userId)

    return { timer }
  }

  async start(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    body: StartTimerRequest,
  ): Promise<StartTimerResponse> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const task = await this.tasksReadService.findAccessRow(projectId, number)

    if (!canMoveTask(context.role, userId, task)) {
      throw new ForbiddenException(TIMER_FORBIDDEN_MESSAGE)
    }

    return this.taskTimersService.start({
      userId,
      projectId,
      taskId: task.id,
      date: body.date,
    })
  }

  async stop(userId: string): Promise<StopTimerResponse> {
    const stopped = await this.taskTimersService.stop(userId)

    if (!stopped) throw new NotFoundException(TIMER_NOT_FOUND_MESSAGE)

    return stopped
  }
}
