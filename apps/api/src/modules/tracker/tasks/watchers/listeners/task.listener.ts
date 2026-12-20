import { Injectable } from '@nestjs/common'
import type { Task } from '@atrium/shared'
import { OnBusEvent } from '@common/events'
import { TASK_BUS_EVENT } from '@shared/constants'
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

  @OnBusEvent(TASK_BUS_EVENT.CREATED)
  onCreated(event: TaskCreatedPayload): Promise<void> {
    const { id, creatorId, assigneeId } = event.task

    return this.taskWatchersService.autoWatch(id, [creatorId, assigneeId])
  }

  @OnBusEvent(TASK_BUS_EVENT.UPDATED)
  onUpdated(event: TaskUpdatedPayload): Promise<void> {
    return this.watchNewAssignee(event.task, event)
  }

  @OnBusEvent(TASK_BUS_EVENT.MOVED)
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
