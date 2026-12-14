import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import {
  SOCKET_EVENT,
  type TaskCommentRequest,
  type TaskCommentResponse,
  type TaskCommentsQuery,
  type TaskCommentsResponse,
} from '@atrium/shared'
import { RealtimeService } from '@modules/realtime'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { isNotFoundError, PrismaService } from '@common/prisma'
import { TasksReadService } from '../tasks-read.service'
import { toOlderThan } from '../tasks.utils'
import { FEED_ORDER } from '../tasks.constants'
import type { FeedCursor } from '../tasks.types'
import { canDeleteTaskComment, toTaskComment } from './task-comments.utils'
import {
  COMMENT_FORBIDDEN_MESSAGE,
  COMMENT_NOT_FOUND_MESSAGE,
  TASK_COMMENT_ORDER,
  TASK_COMMENT_SELECT,
  TASK_COMMENT_FEED_SELECT,
} from './task-comments.constants'
import type { TaskCommentFeedRow, TaskCommentRow } from './task-comments.types'

@Injectable()
export class TaskCommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly realtimeService: RealtimeService,
    private readonly tasksReadService: TasksReadService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    query: TaskCommentsQuery,
  ): Promise<TaskCommentsResponse> {
    const { page, pageSize } = query

    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const taskId = await this.tasksReadService.findId(projectId, number)

    const [rows, total] = await Promise.all([
      this.prisma.db.taskComment.findMany({
        where: { taskId },
        select: TASK_COMMENT_SELECT,
        orderBy: [...TASK_COMMENT_ORDER],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.db.taskComment.count({ where: { taskId } }),
    ])

    return { comments: rows.map(toTaskComment), total, page, pageSize }
  }

  async create(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    { body }: TaskCommentRequest,
  ): Promise<TaskCommentResponse> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const taskId = await this.tasksReadService.findId(projectId, number)

    const row = await this.prisma.db.taskComment.create({
      data: { taskId, authorId: userId, body },
      select: TASK_COMMENT_SELECT,
    })

    const comment = toTaskComment(row)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.COMMENT_CREATED, {
      projectId,
      taskId,
      comment,
    })

    return { comment }
  }

  async update(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    commentId: string,
    { body }: TaskCommentRequest,
  ): Promise<TaskCommentResponse> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const taskId = await this.tasksReadService.findId(projectId, number)

    const prior = await this.findComment(taskId, commentId)

    if (prior.authorId !== userId) {
      throw new ForbiddenException(COMMENT_FORBIDDEN_MESSAGE)
    }

    if (prior.body === body) return { comment: toTaskComment(prior) }

    const row = await this.saveBody(taskId, commentId, userId, body)

    const comment = toTaskComment(row)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.COMMENT_UPDATED, {
      projectId,
      taskId,
      comment,
    })

    return { comment }
  }

  async remove(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    commentId: string,
  ): Promise<void> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const taskId = await this.tasksReadService.findId(projectId, number)

    const comment = await this.findComment(taskId, commentId)

    if (!canDeleteTaskComment(context.role, userId, comment)) {
      throw new ForbiddenException(COMMENT_FORBIDDEN_MESSAGE)
    }

    const { count } = await this.prisma.db.taskComment.deleteMany({
      where: { id: commentId, taskId },
    })

    if (count === 0) return

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.COMMENT_DELETED, {
      projectId,
      taskId,
      commentId,
    })
  }

  private async saveBody(
    taskId: string,
    commentId: string,
    authorId: string,
    body: string,
  ): Promise<TaskCommentRow> {
    try {
      return await this.prisma.db.taskComment.update({
        where: { id: commentId, taskId, authorId },
        data: { body, editedAt: new Date() },
        select: TASK_COMMENT_SELECT,
      })
    } catch (error) {
      if (isNotFoundError(error)) {
        throw new NotFoundException(COMMENT_NOT_FOUND_MESSAGE)
      }

      throw error
    }
  }

  findFeedPage(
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

  private async findComment(
    taskId: string,
    commentId: string,
  ): Promise<TaskCommentRow> {
    const comment = await this.prisma.db.taskComment.findFirst({
      where: { id: commentId, taskId },
      select: TASK_COMMENT_SELECT,
    })

    if (!comment) throw new NotFoundException(COMMENT_NOT_FOUND_MESSAGE)

    return comment
  }
}
