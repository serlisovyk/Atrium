import { Injectable } from '@nestjs/common'
import { OnBusEvent } from '@common/events'
import { TASK_COMMENT_BUS_EVENT } from '@shared/constants'
import {
  type TaskCommentChangedPayload,
  type TaskCommentMentionedPayload,
} from '../../comments'
import { TaskWatchersService } from '../task-watchers.service'

@Injectable()
export class TaskWatchersCommentListener {
  constructor(private readonly taskWatchersService: TaskWatchersService) {}

  @OnBusEvent(TASK_COMMENT_BUS_EVENT.CREATED)
  onCreated(event: TaskCommentChangedPayload): Promise<void> {
    const { taskId, comment } = event

    return this.taskWatchersService.autoWatch(taskId, [comment.authorId])
  }

  @OnBusEvent(TASK_COMMENT_BUS_EVENT.MENTIONED)
  onMentioned(event: TaskCommentMentionedPayload): Promise<void> {
    const { taskId, userIds } = event

    return this.taskWatchersService.autoWatch(taskId, userIds)
  }
}
