import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import { NOTIFICATION_TYPE } from '@atrium/shared'
import {
  TASK_COMMENT_BUS_EVENT,
  type TaskCommentChangedPayload,
} from '@modules/tracker/tasks/comments'
import { NotificationsQueueService } from '../notifications-queue.service'

@Injectable()
export class TaskCommentNotificationsListener {
  constructor(private readonly queueService: NotificationsQueueService) {}

  @OnEvent(TASK_COMMENT_BUS_EVENT.CREATED)
  onCreated(event: TaskCommentChangedPayload): void {
    const { taskId, comment } = event

    this.queueService.enqueue(
      NOTIFICATION_TYPE.TASK_COMMENTED,
      { taskId, actorId: comment.authorId, commentId: comment.id },
      [comment.id],
    )
  }
}
