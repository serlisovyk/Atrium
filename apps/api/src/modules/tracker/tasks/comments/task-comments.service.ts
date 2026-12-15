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
import { isNotFoundError } from '@common/prisma'
import { TasksReadService } from '../tasks-read.service'
import type { FeedCursor } from '../tasks.types'
import { TaskCommentsRepository } from './task-comments.repository'
import { canDeleteTaskComment, toTaskComment } from './task-comments.utils'
import {
  COMMENT_FORBIDDEN_MESSAGE,
  COMMENT_NOT_FOUND_MESSAGE,
} from './task-comments.constants'
import type { TaskCommentFeedRow, TaskCommentRow } from './task-comments.types'

@Injectable()
export class TaskCommentsService {
  constructor(
    private readonly taskCommentsRepository: TaskCommentsRepository,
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
      this.taskCommentsRepository.findPage(taskId, page, pageSize),
      this.taskCommentsRepository.countOfTask(taskId),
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

    const row = await this.taskCommentsRepository.create(taskId, userId, body)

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

    const isDeleted = await this.taskCommentsRepository.deleteInTask(
      taskId,
      commentId,
    )

    if (!isDeleted) return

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
      return await this.taskCommentsRepository.updateBody(
        taskId,
        commentId,
        authorId,
        body,
        new Date(),
      )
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
    return this.taskCommentsRepository.findFeedPage(taskId, size, before)
  }

  private async findComment(
    taskId: string,
    commentId: string,
  ): Promise<TaskCommentRow> {
    const comment = await this.taskCommentsRepository.findInTask(taskId, commentId)

    if (!comment) throw new NotFoundException(COMMENT_NOT_FOUND_MESSAGE)

    return comment
  }
}
