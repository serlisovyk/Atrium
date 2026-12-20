import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  type TaskComment,
  type TaskCommentRequest,
  type TaskCommentResponse,
  type TaskCommentsQuery,
  type TaskCommentsResponse,
} from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import {
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { emitBusEvent } from '@common/events'
import { isNotFoundError } from '@common/prisma'
import { TASK_COMMENT_BUS_EVENT } from '@shared/constants'
import { TasksReadService } from '../tasks-read.service'
import type { FeedCursor } from '../tasks.types'
import { TaskCommentsRepository } from './task-comments.repository'
import {
  canDeleteTaskComment,
  findNewMentionIds,
  toTaskComment,
} from './task-comments.utils'
import {
  COMMENT_FORBIDDEN_MESSAGE,
  COMMENT_NOT_FOUND_MESSAGE,
} from './task-comments.constants'
import type {
  TaskCommentChangedPayload,
  TaskCommentDeletedPayload,
  TaskCommentFeedRow,
  TaskCommentMentionedPayload,
  TaskCommentRow,
} from './task-comments.types'

@Injectable()
export class TaskCommentsService {
  constructor(
    private readonly taskCommentsRepository: TaskCommentsRepository,
    private readonly projectAccessService: ProjectAccessService,
    private readonly eventEmitter: EventEmitter2,
    private readonly tasksReadService: TasksReadService,
    private readonly workspaceAccessService: WorkspaceAccessService,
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
      this.taskCommentsRepository.selectPage(taskId, page, pageSize),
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

    const mentionedIds = await this.findMentionRecipients(
      context.workspace.id,
      projectId,
      body,
      '',
      userId,
    )

    const row = await this.taskCommentsRepository.insert(taskId, userId, body)

    const comment = toTaskComment(row)

    const event: TaskCommentChangedPayload = { projectId, taskId, comment }

    await emitBusEvent(this.eventEmitter, TASK_COMMENT_BUS_EVENT.CREATED, event)

    await this.announceMentions(projectId, comment, mentionedIds)

    return { comment }
  }

  async change(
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

    const mentionedIds = await this.findMentionRecipients(
      context.workspace.id,
      projectId,
      body,
      prior.body,
      userId,
    )

    const row = await this.saveBody(taskId, commentId, userId, body)

    const comment = toTaskComment(row)

    const event: TaskCommentChangedPayload = { projectId, taskId, comment }

    await emitBusEvent(this.eventEmitter, TASK_COMMENT_BUS_EVENT.UPDATED, event)

    await this.announceMentions(projectId, comment, mentionedIds)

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

    const event: TaskCommentDeletedPayload = { projectId, taskId, commentId }

    await emitBusEvent(this.eventEmitter, TASK_COMMENT_BUS_EVENT.DELETED, event)
  }

  private async findMentionRecipients(
    workspaceId: string,
    projectId: string,
    body: string,
    previousBody: string,
    authorId: string,
  ): Promise<string[]> {
    const mentionedIds = findNewMentionIds(body, previousBody, authorId)

    if (mentionedIds.length === 0) return []

    const viewerIds = new Set(
      await this.workspaceAccessService.findProjectViewerIds(workspaceId, projectId),
    )

    return mentionedIds.filter((userId) => viewerIds.has(userId))
  }

  private async announceMentions(
    projectId: string,
    comment: TaskComment,
    userIds: string[],
  ): Promise<void> {
    if (userIds.length === 0) return

    const { id: commentId, taskId, authorId, editedAt } = comment

    const event: TaskCommentMentionedPayload = {
      projectId,
      taskId,
      commentId,
      authorId,
      editedAt,
      userIds,
    }

    await emitBusEvent(this.eventEmitter, TASK_COMMENT_BUS_EVENT.MENTIONED, event)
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
    return this.taskCommentsRepository.selectFeedPage(taskId, size, before)
  }

  private async findComment(
    taskId: string,
    commentId: string,
  ): Promise<TaskCommentRow> {
    const comment = await this.taskCommentsRepository.selectInTask(taskId, commentId)

    if (!comment) throw new NotFoundException(COMMENT_NOT_FOUND_MESSAGE)

    return comment
  }
}
