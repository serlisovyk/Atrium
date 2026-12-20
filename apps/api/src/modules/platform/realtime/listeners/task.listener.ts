import { Injectable } from '@nestjs/common'
import { SOCKET_EVENT } from '@atrium/shared'
import {
  TasksReadService,
  type TaskCreatedPayload,
  type TaskDeletedPayload,
  type TaskLinkedPayload,
  type TaskMovedPayload,
  type TaskParentsPayload,
  type TaskPurgedPayload,
  type TaskRestoredPayload,
  type TaskUpdatedPayload,
} from '@modules/tracker/tasks'
import { OnBusEvent } from '@common/events'
import { TASK_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class TaskListener {
  constructor(
    private readonly realtimeService: RealtimeService,
    private readonly tasksReadService: TasksReadService,
  ) {}

  @OnBusEvent(TASK_BUS_EVENT.CREATED)
  async onCreated(event: TaskCreatedPayload): Promise<void> {
    const { projectId, task } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_CREATED, {
      projectId,
      task,
    })

    await this.publishParents(event)
  }

  @OnBusEvent(TASK_BUS_EVENT.UPDATED)
  async onUpdated(event: TaskUpdatedPayload): Promise<void> {
    const { projectId, task } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_UPDATED, {
      projectId,
      task,
    })

    if (event.movedSubtasks > 0) this.realtimeService.publishResync(projectId)

    await this.publishParents(event)
  }

  @OnBusEvent(TASK_BUS_EVENT.MOVED)
  async onMoved(event: TaskMovedPayload): Promise<void> {
    const { projectId, task, beforeId, afterId } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_MOVED, {
      projectId,
      task,
      beforeId,
      afterId,
    })

    await this.publishParents(event)
  }

  @OnBusEvent(TASK_BUS_EVENT.DELETED)
  async onDeleted(event: TaskDeletedPayload): Promise<void> {
    const { projectId, taskId, subtaskIds } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_DELETED, {
      projectId,
      taskId,
      subtaskIds,
    })

    await this.publishParents(event)
  }

  @OnBusEvent(TASK_BUS_EVENT.RESTORED)
  async onRestored(event: TaskRestoredPayload): Promise<void> {
    const { projectId, task } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_RESTORED, {
      projectId,
      task,
    })

    if (event.subtaskCount > 0) this.realtimeService.publishResync(projectId)

    await this.publishParents(event)
  }

  @OnBusEvent(TASK_BUS_EVENT.PURGED)
  onPurged(event: TaskPurgedPayload): void {
    const { projectId } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TRASH_CHANGED, {
      projectId,
    })
  }

  @OnBusEvent(TASK_BUS_EVENT.LINKED)
  async onLinked(event: TaskLinkedPayload): Promise<void> {
    await this.publishEnds(event)
  }

  @OnBusEvent(TASK_BUS_EVENT.UNLINKED)
  async onUnlinked(event: TaskLinkedPayload): Promise<void> {
    await this.publishEnds(event)
  }

  private async publishEnds(event: TaskLinkedPayload): Promise<void> {
    const { source, target } = event

    await this.publishTask(source.key, source.projectId, source.taskId)

    await this.publishTask(target.key, target.projectId, target.taskId)
  }

  private async publishParents(event: TaskParentsPayload): Promise<void> {
    const { projectId, key, parentIds } = event

    for (const parentId of parentIds) {
      await this.publishTask(key, projectId, parentId)
    }
  }

  private async publishTask(
    key: string,
    projectId: string,
    taskId: string,
  ): Promise<void> {
    const task = await this.tasksReadService.presentInProject(key, projectId, taskId)

    if (!task) return

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_UPDATED, {
      projectId,
      task,
    })
  }
}
