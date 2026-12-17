import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import type { Task } from '@atrium/shared'
import { TASK_BUS_EVENT } from '../../tasks.constants'
import type {
  TaskCreatedPayload,
  TaskMovedPayload,
  TaskPriorPayload,
  TaskUpdatedPayload,
} from '../../tasks.types'
import { TaskWatchersService } from '../task-watchers.service'

@Injectable()
export class TaskWatchersTaskListener {
  constructor(private readonly taskWatchersService: TaskWatchersService) {}

  @OnEvent(TASK_BUS_EVENT.CREATED)
  onCreated(event: TaskCreatedPayload): Promise<void> {
    const { id, creatorId, assigneeId } = event.task

    return this.taskWatchersService.autoWatch(id, [creatorId, assigneeId])
  }

  @OnEvent(TASK_BUS_EVENT.UPDATED)
  onUpdated(event: TaskUpdatedPayload): Promise<void> {
    return this.watchNewAssignee(event.task, event)
  }

  @OnEvent(TASK_BUS_EVENT.MOVED)
  onMoved(event: TaskMovedPayload): Promise<void> {
    return this.watchNewAssignee(event.task, event)
  }

  private async watchNewAssignee(
    task: Task,
    prior: TaskPriorPayload,
  ): Promise<void> {
    if (task.assigneeId === prior.priorAssigneeId) return

    await this.taskWatchersService.autoWatch(task.id, [task.assigneeId])
  }
}
