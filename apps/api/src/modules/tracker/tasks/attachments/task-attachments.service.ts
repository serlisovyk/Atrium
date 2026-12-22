import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  ERROR_CODE,
  FILE_PURPOSE,
  TASK_ATTACHMENTS_MAX,
  TASK_EVENT_TYPE,
  type CreateTaskAttachmentRequest,
  type TaskAttachment,
  type TaskAttachmentResponse,
  type TaskAttachmentsResponse,
} from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { FileAssignmentService } from '@modules/platform/files/assignment'
import { AttachmentUrlsService } from '@modules/platform/files/attachments'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { emitBusEvent } from '@common/events'
import { PrismaService } from '@common/prisma'
import { TASK_ATTACHMENT_BUS_EVENT } from '@shared/constants'
import { TasksReadService } from '../tasks-read.service'
import { TaskHistoryService } from '../history'
import { TaskAttachmentsRepository } from './task-attachments.repository'
import { canRemoveTaskAttachment, toTaskAttachment } from './task-attachments.utils'
import {
  ATTACHMENT_FORBIDDEN_MESSAGE,
  ATTACHMENT_NOT_FOUND_MESSAGE,
  ATTACHMENTS_LIMIT_MESSAGE,
  FILE_ATTACHED_MESSAGE,
} from './task-attachments.constants'
import type {
  TaskAttachmentAddedPayload,
  TaskAttachmentRemovedPayload,
  TaskAttachmentRow,
} from './task-attachments.types'

@Injectable()
export class TaskAttachmentsService {
  constructor(
    private readonly taskAttachmentsRepository: TaskAttachmentsRepository,
    private readonly projectAccessService: ProjectAccessService,
    private readonly tasksReadService: TasksReadService,
    private readonly taskHistoryService: TaskHistoryService,
    private readonly fileAssignmentService: FileAssignmentService,
    private readonly attachmentUrlsService: AttachmentUrlsService,
    private readonly usersService: UsersService,
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
  ): Promise<TaskAttachmentsResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const taskId = await this.tasksReadService.findId(projectId, number)

    const rows = await this.taskAttachmentsRepository.selectOfTask(taskId)

    const attachments = await this.present(rows)

    return { attachments }
  }

  async add(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    { fileId }: CreateTaskAttachmentRequest,
  ): Promise<TaskAttachmentResponse> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const row = await this.prisma.runTransaction(async () => {
      const taskId = await this.tasksReadService.holdId(projectId, number)

      await this.assertUnderLimit(taskId)

      await this.takeFile(context.workspace.id, userId, fileId)

      const inserted = await this.taskAttachmentsRepository.insert({
        taskId,
        fileId,
        createdById: userId,
      })

      await this.taskHistoryService.record([
        {
          taskId,
          actorId: userId,
          type: TASK_EVENT_TYPE.ATTACHMENT_ADDED,
          before: null,
          after: { name: inserted.file.name },
        },
      ])

      return inserted
    })

    const [attachment] = await this.present([row])

    if (!attachment) throw new NotFoundException(ATTACHMENT_NOT_FOUND_MESSAGE)

    const event: TaskAttachmentAddedPayload = {
      projectId,
      taskId: row.taskId,
      attachment,
    }

    await emitBusEvent(this.eventEmitter, TASK_ATTACHMENT_BUS_EVENT.ADDED, event)

    return { attachment }
  }

  async remove(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    attachmentId: string,
  ): Promise<void> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const taskId = await this.tasksReadService.findId(projectId, number)

    const row = await this.findAttachment(taskId, attachmentId)

    if (!canRemoveTaskAttachment(context.role, userId, row)) {
      throw new ForbiddenException(ATTACHMENT_FORBIDDEN_MESSAGE)
    }

    const isRemoved = await this.prisma.runTransaction(() =>
      this.discardAttachment(userId, row),
    )

    if (!isRemoved) return

    this.fileAssignmentService.queueRemoval(row.fileId)

    const event: TaskAttachmentRemovedPayload = { projectId, taskId, attachmentId }

    await emitBusEvent(this.eventEmitter, TASK_ATTACHMENT_BUS_EVENT.REMOVED, event)
  }

  private async takeFile(
    workspaceId: string,
    userId: string,
    fileId: string,
  ): Promise<void> {
    await this.fileAssignmentService.assertTakeable({
      id: fileId,
      uploadedById: userId,
      workspaceId,
      purpose: FILE_PURPOSE.ATTACHMENT,
    })

    if (await this.taskAttachmentsRepository.existsOfFile(fileId)) {
      throw new ConflictException(FILE_ATTACHED_MESSAGE)
    }

    await this.fileAssignmentService.markAttached(fileId)
  }

  private async discardAttachment(
    actorId: string,
    row: TaskAttachmentRow,
  ): Promise<boolean> {
    const { id, taskId, fileId, file } = row

    const isDeleted = await this.taskAttachmentsRepository.deleteById(id)

    if (!isDeleted) return false

    await this.fileAssignmentService.release(fileId)

    await this.taskHistoryService.record([
      {
        taskId,
        actorId,
        type: TASK_EVENT_TYPE.ATTACHMENT_REMOVED,
        before: { name: file.name },
        after: null,
      },
    ])

    return true
  }

  private async present(
    rows: readonly TaskAttachmentRow[],
  ): Promise<TaskAttachment[]> {
    const [urls, summaries] = await Promise.all([
      this.attachmentUrlsService.findUrls(rows.map(({ file }) => file)),
      this.usersService.findSummaryMap(rows.map(({ createdById }) => createdById)),
    ])

    return rows.flatMap((row) => {
      const links = urls.get(row.fileId)

      if (!links) return []

      const creator = summaries.get(row.createdById)

      const createdBy = creator
        ? { id: creator.id, name: creator.name, avatarUrl: creator.avatarUrl }
        : null

      return [toTaskAttachment(row, links, createdBy)]
    })
  }

  private async assertUnderLimit(taskId: string): Promise<void> {
    const count = await this.taskAttachmentsRepository.countOfTask(taskId)

    if (count < TASK_ATTACHMENTS_MAX) return

    throw new ConflictException({
      message: ATTACHMENTS_LIMIT_MESSAGE,
      code: ERROR_CODE.TASK_ATTACHMENTS_LIMIT,
    })
  }

  private async findAttachment(
    taskId: string,
    attachmentId: string,
  ): Promise<TaskAttachmentRow> {
    const row = await this.taskAttachmentsRepository.selectInTask(
      taskId,
      attachmentId,
    )

    if (!row) throw new NotFoundException(ATTACHMENT_NOT_FOUND_MESSAGE)

    return row
  }
}
