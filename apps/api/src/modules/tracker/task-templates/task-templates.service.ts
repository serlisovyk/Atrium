import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import {
  FIELD_ERROR_CODE,
  SOCKET_EVENT,
  type CreateTaskFromTemplateRequest,
  type CreateTaskTemplateRequest,
  type TaskResponse,
  type TaskTemplateResponse,
  type TaskTemplatesResponse,
  type UpdateTaskTemplateRequest,
} from '@atrium/shared'
import { RealtimeService } from '@modules/realtime'
import { LabelsService } from '@modules/tracker/labels'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TasksService } from '@modules/tracker/tasks'
import type { WorkspaceContext } from '@modules/workspaces/access'
import {
  isNotFoundError,
  isUniqueConstraintError,
  PrismaService,
  type DbClient,
} from '@common/prisma'
import {
  isTitleTooLong,
  toNameKey,
  toTaskLabelIds,
  toTaskRequest,
  toTaskTemplate,
} from './task-templates.utils'
import {
  TASK_TEMPLATE_LABELS_INVALID_MESSAGE,
  TASK_TEMPLATE_NAME_TAKEN_MESSAGE,
  TASK_TEMPLATE_NOT_FOUND_MESSAGE,
  TASK_TEMPLATE_ORDER,
  TASK_TEMPLATE_SELECT,
  TASK_TEMPLATE_TITLE_TOO_LONG_MESSAGE,
} from './task-templates.constants'
import type { TaskTemplateRow } from './task-templates.types'

@Injectable()
export class TaskTemplatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly labelsService: LabelsService,
    private readonly tasksService: TasksService,
    private readonly realtimeService: RealtimeService,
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

    const rows = await this.prisma.taskTemplate.findMany({
      where: { projectId },
      select: TASK_TEMPLATE_SELECT,
      orderBy: [...TASK_TEMPLATE_ORDER],
    })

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

    const uniqueLabelIds = [...new Set(labelIds)]

    await this.assertLabels(projectId, uniqueLabelIds)

    try {
      const row = await this.prisma.$transaction(async (transaction) => {
        const created = await transaction.taskTemplate.create({
          data: { ...fields, projectId, name, nameKey: toNameKey(name) },
          select: TASK_TEMPLATE_SELECT,
        })

        await this.replaceLabels(created.id, uniqueLabelIds, transaction)

        const labels = uniqueLabelIds.map((labelId) => ({ labelId }))

        return { ...created, labels }
      })

      const template = toTaskTemplate(row)

      this.realtimeService.publishToProject(
        projectId,
        SOCKET_EVENT.TASK_TEMPLATE_CREATED,
        { projectId, template },
      )

      return { template }
    } catch (error) {
      this.rethrowWriteError(error)
    }
  }

  async update(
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
      const row = await this.prisma.$transaction(async (transaction) => {
        const found = await transaction.taskTemplate.findFirst({
          where: { id, projectId },
          select: { id: true },
        })

        if (!found) throw new NotFoundException(TASK_TEMPLATE_NOT_FOUND_MESSAGE)

        if (uniqueLabelIds) {
          await this.replaceLabels(id, uniqueLabelIds, transaction)
        }

        return transaction.taskTemplate.update({
          where: { id, projectId },
          data: {
            ...fields,
            name,
            nameKey,
          },
          select: TASK_TEMPLATE_SELECT,
        })
      })

      const template = toTaskTemplate(row)

      this.realtimeService.publishToProject(
        projectId,
        SOCKET_EVENT.TASK_TEMPLATE_UPDATED,
        { projectId, template },
      )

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

    const { count } = await this.prisma.taskTemplate.deleteMany({
      where: { id, projectId },
    })

    if (count === 0) throw new NotFoundException(TASK_TEMPLATE_NOT_FOUND_MESSAGE)

    this.realtimeService.publishToProject(
      projectId,
      SOCKET_EVENT.TASK_TEMPLATE_DELETED,
      { projectId, templateId: id },
    )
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

    return this.tasksService.update(context, userId, key, created.task.number, {
      labelIds,
    })
  }

  private async findInProject(
    projectId: string,
    id: string,
  ): Promise<TaskTemplateRow> {
    const template = await this.prisma.taskTemplate.findFirst({
      where: { id, projectId },
      select: TASK_TEMPLATE_SELECT,
    })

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
    client: DbClient<'taskTemplateLabel'>,
  ): Promise<void> {
    await client.taskTemplateLabel.deleteMany({ where: { templateId } })

    await client.taskTemplateLabel.createMany({
      data: labelIds.map((labelId) => ({ templateId, labelId })),
    })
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
}
