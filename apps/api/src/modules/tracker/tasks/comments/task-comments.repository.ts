import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { toOlderThan } from '../tasks-where.utils'
import { FEED_ORDER } from '../tasks.constants'
import type { FeedCursor } from '../tasks.types'
import {
  TASK_COMMENT_FEED_SELECT,
  TASK_COMMENT_ORDER,
  TASK_COMMENT_SELECT,
} from './task-comments.constants'
import type { TaskCommentFeedRow, TaskCommentRow } from './task-comments.types'

@Injectable()
export class TaskCommentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  selectPage(
    taskId: string,
    page: number,
    pageSize: number,
  ): Promise<TaskCommentRow[]> {
    return this.prisma.db.taskComment.findMany({
      where: { taskId },
      select: TASK_COMMENT_SELECT,
      orderBy: [...TASK_COMMENT_ORDER],
      skip: (page - 1) * pageSize,
      take: pageSize,
    })
  }

  countOfTask(taskId: string): Promise<number> {
    return this.prisma.db.taskComment.count({ where: { taskId } })
  }

  insert(taskId: string, authorId: string, body: string): Promise<TaskCommentRow> {
    return this.prisma.db.taskComment.create({
      data: { taskId, authorId, body },
      select: TASK_COMMENT_SELECT,
    })
  }

  selectInTask(taskId: string, commentId: string): Promise<TaskCommentRow | null> {
    return this.prisma.db.taskComment.findFirst({
      where: { id: commentId, taskId },
      select: TASK_COMMENT_SELECT,
    })
  }

  updateBody(
    taskId: string,
    commentId: string,
    authorId: string,
    body: string,
    editedAt: Date,
  ): Promise<TaskCommentRow> {
    return this.prisma.db.taskComment.update({
      where: { id: commentId, taskId, authorId },
      data: { body, editedAt },
      select: TASK_COMMENT_SELECT,
    })
  }

  async deleteInTask(taskId: string, commentId: string): Promise<boolean> {
    const { count } = await this.prisma.db.taskComment.deleteMany({
      where: { id: commentId, taskId },
    })

    return count > 0
  }

  selectFeedPage(
    taskId: string,
    size: number,
    before?: FeedCursor,
  ): Promise<TaskCommentFeedRow[]> {
    return this.prisma.db.taskComment.findMany({
      where: { taskId, ...(before && toOlderThan(before)) },
      select: TASK_COMMENT_FEED_SELECT,
      orderBy: [...FEED_ORDER],
      take: size,
    })
  }
}
