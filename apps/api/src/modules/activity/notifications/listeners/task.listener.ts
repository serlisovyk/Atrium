import { Injectable } from '@nestjs/common'
import { NOTIFICATION_TYPE, type Task } from '@atrium/shared'
import {
  type TaskCreatedPayload,
  type TaskMovedPayload,
  type TaskPriorPayload,
  type TaskUpdatedPayload,
} from '@modules/tracker/tasks'
import { OnBusEvent } from '@common/events'
import { TASK_BUS_EVENT } from '@shared/constants'
import { NotificationsQueueService } from '../queue'

@Injectable()
export class TaskNotificationsListener {
  constructor(private readonly queueService: NotificationsQueueService) {}

  @OnBusEvent(TASK_BUS_EVENT.CREATED)
  onCreated(event: TaskCreatedPayload): void {
    const { task } = event

    if (task.creatorId) this.enqueueAssignment(task, task.creatorId)
  }

  @OnBusEvent(TASK_BUS_EVENT.UPDATED)
  onUpdated(event: TaskUpdatedPayload): void {
    this.enqueueChanges(event.task, event)
  }

  @OnBusEvent(TASK_BUS_EVENT.MOVED)
  onMoved(event: TaskMovedPayload): void {
    this.enqueueChanges(event.task, event)
  }

  private enqueueChanges(task: Task, prior: TaskPriorPayload): void {
    const { actorId, priorAssigneeId, priorStatusId } = prior

    if (task.assigneeId !== priorAssigneeId) this.enqueueAssignment(task, actorId)

    if (task.statusId === priorStatusId) return

    this.queueService.enqueue(
      NOTIFICATION_TYPE.TASK_STATUS_CHANGED,
      { taskId: task.id, actorId, statusId: task.statusId },
      [task.id, Date.parse(task.updatedAt)],
    )
  }

  private enqueueAssignment(task: Task, actorId: string): void {
    const { id, assigneeId, updatedAt } = task

    if (!assigneeId) return

    this.queueService.enqueue(
      NOTIFICATION_TYPE.TASK_ASSIGNED,
      { taskId: id, actorId, assigneeId },
      [id, assigneeId, Date.parse(updatedAt)],
    )
  }
}
