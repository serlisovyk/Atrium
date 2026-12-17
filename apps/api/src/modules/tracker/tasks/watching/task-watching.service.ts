import { Injectable } from '@nestjs/common'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { TasksReadService } from '../tasks-read.service'
import { TaskWatchersService } from '../watchers'

@Injectable()
export class TaskWatchingService {
  constructor(
    private readonly projectAccessService: ProjectAccessService,
    private readonly tasksReadService: TasksReadService,
    private readonly taskWatchersService: TaskWatchersService,
  ) {}

  async watch(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
  ): Promise<void> {
    const taskId = await this.findTaskId(context, userId, key, number)

    await this.taskWatchersService.watch(userId, taskId)
  }

  async unwatch(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
  ): Promise<void> {
    const taskId = await this.findTaskId(context, userId, key, number)

    await this.taskWatchersService.unwatch(userId, taskId)
  }

  private async findTaskId(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
  ): Promise<string> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    return this.tasksReadService.findId(projectId, number)
  }
}
