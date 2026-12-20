import { Injectable } from '@nestjs/common'
import { SOCKET_EVENT } from '@atrium/shared'
import {
  type TaskCommentChangedPayload,
  type TaskCommentDeletedPayload,
} from '@modules/tracker/tasks/comments'
import { OnBusEvent } from '@common/events'
import { TASK_COMMENT_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class TaskCommentListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnBusEvent(TASK_COMMENT_BUS_EVENT.CREATED)
  onCreated(event: TaskCommentChangedPayload): void {
    this.realtimeService.publishToProject(
      event.projectId,
      SOCKET_EVENT.COMMENT_CREATED,
      event,
    )
  }

  @OnBusEvent(TASK_COMMENT_BUS_EVENT.UPDATED)
  onUpdated(event: TaskCommentChangedPayload): void {
    this.realtimeService.publishToProject(
      event.projectId,
      SOCKET_EVENT.COMMENT_UPDATED,
      event,
    )
  }

  @OnBusEvent(TASK_COMMENT_BUS_EVENT.DELETED)
  onDeleted(event: TaskCommentDeletedPayload): void {
    this.realtimeService.publishToProject(
      event.projectId,
      SOCKET_EVENT.COMMENT_DELETED,
      event,
    )
  }
}
