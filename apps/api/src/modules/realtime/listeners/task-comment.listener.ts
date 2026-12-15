import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import { SOCKET_EVENT } from '@atrium/shared'
import {
  TASK_COMMENT_BUS_EVENT,
  type TaskCommentChangedPayload,
  type TaskCommentDeletedPayload,
} from '@modules/tracker/tasks/comments'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class TaskCommentListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnEvent(TASK_COMMENT_BUS_EVENT.CREATED)
  onCreated(event: TaskCommentChangedPayload): void {
    this.realtimeService.publishToProject(
      event.projectId,
      SOCKET_EVENT.COMMENT_CREATED,
      event,
    )
  }

  @OnEvent(TASK_COMMENT_BUS_EVENT.UPDATED)
  onUpdated(event: TaskCommentChangedPayload): void {
    this.realtimeService.publishToProject(
      event.projectId,
      SOCKET_EVENT.COMMENT_UPDATED,
      event,
    )
  }

  @OnEvent(TASK_COMMENT_BUS_EVENT.DELETED)
  onDeleted(event: TaskCommentDeletedPayload): void {
    this.realtimeService.publishToProject(
      event.projectId,
      SOCKET_EVENT.COMMENT_DELETED,
      event,
    )
  }
}
