import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import { findMentionedUserIds, NOTIFICATION_TYPE } from '@atrium/shared'
import {
  type TaskCommentChangedPayload,
  type TaskCommentMentionedPayload,
} from '@modules/tracker/tasks/comments'
import { TASK_COMMENT_BUS_EVENT } from '@shared/constants'
import { NotificationsQueueService } from '../notifications-queue.service'

@Injectable()
export class TaskCommentNotificationsListener {
  constructor(private readonly queueService: NotificationsQueueService) {}

  @OnEvent(TASK_COMMENT_BUS_EVENT.CREATED)
  onCreated(event: TaskCommentChangedPayload): void {
    const { taskId, comment } = event

    this.queueService.enqueue(
      NOTIFICATION_TYPE.TASK_COMMENTED,
      {
        taskId,
        actorId: comment.authorId,
        commentId: comment.id,
        mentionedIds: findMentionedUserIds(comment.body),
      },
      [comment.id],
    )
  }

  @OnEvent(TASK_COMMENT_BUS_EVENT.MENTIONED)
  onMentioned(event: TaskCommentMentionedPayload): void {
    const { taskId, authorId, commentId, editedAt, userIds } = event

    const idParts = editedAt ? [commentId, Date.parse(editedAt)] : [commentId]

    this.queueService.enqueue(
      NOTIFICATION_TYPE.COMMENT_MENTION,
      { taskId, actorId: authorId, commentId, userIds },
      idParts,
    )
  }
}
