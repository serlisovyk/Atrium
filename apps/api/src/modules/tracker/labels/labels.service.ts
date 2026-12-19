import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  FIELD_ERROR_CODE,
  type CreateLabelRequest,
  type LabelResponse,
  type LabelsResponse,
  type UpdateLabelRequest,
} from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import {
  isNotFoundError,
  isUniqueConstraintError,
  PrismaService,
} from '@common/prisma'
import { LABEL_BUS_EVENT } from '@shared/constants'
import { LabelsRepository } from './labels.repository'
import { TaskLabelsRepository } from './task-labels.repository'
import { toNameKey } from './labels.utils'
import {
  LABEL_NAME_TAKEN_MESSAGE,
  LABEL_NOT_FOUND_MESSAGE,
} from './labels.constants'
import type {
  LabelChangedPayload,
  LabelDeletedPayload,
  LabelRow,
} from './labels.types'

@Injectable()
export class LabelsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly labelsRepository: LabelsRepository,
    private readonly taskLabelsRepository: TaskLabelsRepository,
    private readonly projectAccessService: ProjectAccessService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<LabelsResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const labels = await this.labelsRepository.findOfProject(projectId)

    return { labels }
  }

  findByIds(projectId: string, labelIds: readonly string[]): Promise<LabelRow[]> {
    return this.labelsRepository.findByIds(projectId, labelIds)
  }

  async areInProject(
    projectId: string,
    labelIds: readonly string[],
  ): Promise<boolean> {
    const knownCount = await this.labelsRepository.countInProject(
      projectId,
      labelIds,
    )

    return knownCount === labelIds.length
  }

  replaceTaskLabels(taskId: string, labelIds: readonly string[]): Promise<void> {
    return this.taskLabelsRepository.replaceOfTask(taskId, labelIds)
  }

  async copy(sourceProjectId: string, projectId: string): Promise<void> {
    const seeds = await this.labelsRepository.findSeeds(sourceProjectId)

    await this.labelsRepository.createMany(projectId, seeds)
  }

  async create(
    context: WorkspaceContext,
    userId: string,
    key: string,
    request: CreateLabelRequest,
  ): Promise<LabelResponse> {
    const { name, color } = request

    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    try {
      const label = await this.labelsRepository.create(projectId, {
        name,
        nameKey: toNameKey(name),
        color,
      })

      const event: LabelChangedPayload = { projectId, label }

      await this.eventEmitter.emitAsync(LABEL_BUS_EVENT.CREATED, event)

      return { label }
    } catch (error) {
      this.rethrowNameTaken(error)
    }
  }

  async update(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
    request: UpdateLabelRequest,
  ): Promise<LabelResponse> {
    const { name, color } = request

    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    try {
      const label = await this.labelsRepository.update(id, projectId, {
        name,
        nameKey: name === undefined ? undefined : toNameKey(name),
        color,
      })

      const event: LabelChangedPayload = { projectId, label }

      await this.eventEmitter.emitAsync(LABEL_BUS_EVENT.UPDATED, event)

      return { label }
    } catch (error) {
      if (isNotFoundError(error)) {
        throw new NotFoundException(LABEL_NOT_FOUND_MESSAGE)
      }

      this.rethrowNameTaken(error)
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

    const taskCount = await this.prisma.runTransaction(async () => {
      const label = await this.labelsRepository.findIdInProject(projectId, id)

      if (!label) throw new NotFoundException(LABEL_NOT_FOUND_MESSAGE)

      const attachedCount = await this.taskLabelsRepository.countOfLabel(id)

      await this.labelsRepository.delete(id, projectId)

      return attachedCount
    })

    const event: LabelDeletedPayload = { projectId, labelId: id, taskCount }

    await this.eventEmitter.emitAsync(LABEL_BUS_EVENT.DELETED, event)
  }

  private rethrowNameTaken(error: unknown): never {
    if (!isUniqueConstraintError(error)) throw error

    throw new ConflictException({
      message: LABEL_NAME_TAKEN_MESSAGE,
      details: { name: FIELD_ERROR_CODE.NAME_TAKEN },
    })
  }
}
