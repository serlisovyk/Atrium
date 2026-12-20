import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  ERROR_CODE,
  FIELD_ERROR_CODE,
  TASK_TEMPLATES_PER_PROJECT_MAX,
  type CreateTaskFromTemplateRequest,
  type CreateTaskTemplateRequest,
  type TaskResponse,
  type TaskTemplateResponse,
  type TaskTemplatesResponse,
  type UpdateTaskTemplateRequest,
} from '@atrium/shared'
import { LabelsService } from '@modules/tracker/labels'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { emitBusEvent } from '@common/events'
import {
  isNotFoundError,
  isUniqueConstraintError,
  PrismaService,
} from '@common/prisma'
import { TASK_TEMPLATE_BUS_EVENT } from '@shared/constants'
import { toNameKey } from '@shared/utils'
import { TasksService } from '../tasks.service'
import { TaskTemplatesRepository } from './task-templates.repository'
import {
  isTitleTooLong,
  toTaskLabelIds,
  toTaskRequest,
  toTaskTemplate,
} from './task-templates.utils'
import {
  TASK_TEMPLATE_LABELS_INVALID_MESSAGE,
  TASK_TEMPLATE_NAME_TAKEN_MESSAGE,
  TASK_TEMPLATE_NOT_FOUND_MESSAGE,
  TASK_TEMPLATE_TITLE_TOO_LONG_MESSAGE,
  TASK_TEMPLATES_LIMIT_MESSAGE,
} from './task-templates.constants'
import type {
  TaskTemplateChangedPayload,
  TaskTemplateDeletedPayload,
  TaskTemplateRow,
} from './task-templates.types'

@Injectable()
export class TaskTemplatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly taskTemplatesRepository: TaskTemplatesRepository,
    private readonly projectAccessService: ProjectAccessService,
    private readonly labelsService: LabelsService,
    private readonly tasksService: TasksService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<TaskTemplatesResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const rows = await this.taskTemplatesRepository.selectAllInProject(projectId)

    const templates = rows.map(toTaskTemplate)

    return { templates }
  }

  async create(
    context: WorkspaceContext,
    userId: string,
    key: string,
    request: CreateTaskTemplateRequest,
  ): Promise<TaskTemplateResponse> {
    const { name, labelIds, ...fields } = request

    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    await this.assertUnderLimit(projectId)

    const uniqueLabelIds = [...new Set(labelIds)]

    await this.assertLabels(projectId, uniqueLabelIds)

    try {
      const row = await this.prisma.runTransaction(async () => {
        const created = await this.taskTemplatesRepository.insert({
          ...fields,
          projectId,
          name,
          nameKey: toNameKey(name),
        })

        await this.replaceLabels(created.id, uniqueLabelIds)

        const labels = uniqueLabelIds.map((labelId) => ({ labelId }))

        return { ...created, labels }
      })

      const template = toTaskTemplate(row)

      const event: TaskTemplateChangedPayload = { projectId, template }

      await emitBusEvent(this.eventEmitter, TASK_TEMPLATE_BUS_EVENT.CREATED, event)

      return { template }
    } catch (error) {
      this.rethrowWriteError(error)
    }
  }

  async change(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
    request: UpdateTaskTemplateRequest,
  ): Promise<TaskTemplateResponse> {
    const { name, labelIds, ...fields } = request

    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const uniqueLabelIds = labelIds && [...new Set(labelIds)]

    const nameKey = name && toNameKey(name)

    if (uniqueLabelIds) await this.assertLabels(projectId, uniqueLabelIds)

    try {
      const row = await this.prisma.runTransaction(async () => {
        const isFound = await this.taskTemplatesRepository.existsInProject(
          id,
          projectId,
        )

        if (!isFound) throw new NotFoundException(TASK_TEMPLATE_NOT_FOUND_MESSAGE)

        if (uniqueLabelIds) {
          await this.replaceLabels(id, uniqueLabelIds)
        }

        return this.taskTemplatesRepository.update(id, projectId, {
          ...fields,
          name,
          nameKey,
        })
      })

      const template = toTaskTemplate(row)

      const event: TaskTemplateChangedPayload = { projectId, template }

      await emitBusEvent(this.eventEmitter, TASK_TEMPLATE_BUS_EVENT.UPDATED, event)

      return { template }
    } catch (error) {
      this.rethrowWriteError(error)
    }
  }

  async remove(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
  ): Promise<void> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const isRemoved = await this.taskTemplatesRepository.deleteInProject(
      id,
      projectId,
    )

    if (!isRemoved) throw new NotFoundException(TASK_TEMPLATE_NOT_FOUND_MESSAGE)

    const event: TaskTemplateDeletedPayload = { projectId, templateId: id }

    await emitBusEvent(this.eventEmitter, TASK_TEMPLATE_BUS_EVENT.DELETED, event)
  }

  async createTask(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
    request: CreateTaskFromTemplateRequest,
  ): Promise<TaskResponse> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const template = await this.findInProject(projectId, id)

    const taskRequest = toTaskRequest(template, request)

    if (isTitleTooLong(taskRequest.title)) {
      throw new BadRequestException({
        message: TASK_TEMPLATE_TITLE_TOO_LONG_MESSAGE,
        details: { title: FIELD_ERROR_CODE.TOO_LONG },
      })
    }

    const labelIds = toTaskLabelIds(template, request)

    await this.assertLabels(projectId, labelIds)

    const created = await this.tasksService.create(context, userId, key, taskRequest)

    if (labelIds.length === 0) return created

    return this.tasksService.change(context, userId, key, created.task.number, {
      labelIds,
    })
  }

  private async findInProject(
    projectId: string,
    id: string,
  ): Promise<TaskTemplateRow> {
    const template = await this.taskTemplatesRepository.selectInProject(
      id,
      projectId,
    )

    if (!template) throw new NotFoundException(TASK_TEMPLATE_NOT_FOUND_MESSAGE)

    return template
  }

  private async assertLabels(
    projectId: string,
    labelIds: readonly string[],
  ): Promise<void> {
    const areKnown = await this.labelsService.areInProject(projectId, labelIds)

    if (areKnown) return

    throw new BadRequestException({
      message: TASK_TEMPLATE_LABELS_INVALID_MESSAGE,
      details: { labelIds: FIELD_ERROR_CODE.INVALID },
    })
  }

  private async replaceLabels(
    templateId: string,
    labelIds: readonly string[],
  ): Promise<void> {
    await this.taskTemplatesRepository.updateOfTemplate(templateId, labelIds)
  }

  private rethrowWriteError(error: unknown): never {
    if (isNotFoundError(error)) {
      throw new NotFoundException(TASK_TEMPLATE_NOT_FOUND_MESSAGE)
    }

    if (!isUniqueConstraintError(error)) throw error

    throw new ConflictException({
      message: TASK_TEMPLATE_NAME_TAKEN_MESSAGE,
      details: { name: FIELD_ERROR_CODE.NAME_TAKEN },
    })
  }

  private async assertUnderLimit(projectId: string): Promise<void> {
    const count = await this.taskTemplatesRepository.countOfProject(projectId)

    if (count < TASK_TEMPLATES_PER_PROJECT_MAX) return

    throw new ConflictException({
      message: TASK_TEMPLATES_LIMIT_MESSAGE,
      code: ERROR_CODE.TASK_TEMPLATES_LIMIT,
    })
  }
}
