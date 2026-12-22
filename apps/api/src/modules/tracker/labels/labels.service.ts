import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  ERROR_CODE,
  FIELD_ERROR_CODE,
  LABELS_PER_PROJECT_MAX,
  type CreateLabelRequest,
  type LabelResponse,
  type LabelsResponse,
  type UpdateLabelRequest,
} from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { emitBusEvent } from '@common/events'
import {
  isNotFoundError,
  isUniqueConstraintError,
  PrismaService,
} from '@common/prisma'
import { LABEL_BUS_EVENT } from '@shared/constants'
import { toNameKey } from '@shared/utils'
import { LabelsRepository } from './labels.repository'
import { getUnknownLabelMessage, toOptionalNameKey } from './labels.utils'
import {
  LABEL_NAME_TAKEN_MESSAGE,
  LABEL_NOT_FOUND_MESSAGE,
  LABELS_LIMIT_MESSAGE,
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

    const labels = await this.labelsRepository.selectOfProject(projectId)

    return { labels }
  }

  findByIds(projectId: string, labelIds: readonly string[]): Promise<LabelRow[]> {
    return this.labelsRepository.selectByIds(projectId, labelIds)
  }

  async findIdsByNames(
    projectId: string,
    names: readonly string[],
  ): Promise<string[]> {
    const nameKeys = names.map(toNameKey)

    const rows = await this.labelsRepository.selectByNameKeys(projectId, nameKeys)

    const idsByNameKey = new Map(rows.map(({ id, nameKey }) => [nameKey, id]))

    return names.map((name) => {
      const id = idsByNameKey.get(toNameKey(name))

      if (!id) throw new NotFoundException(getUnknownLabelMessage(name))

      return id
    })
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
    return this.labelsRepository.updateOfTask(taskId, labelIds)
  }

  async copy(sourceProjectId: string, projectId: string): Promise<void> {
    const seeds = await this.labelsRepository.selectSeeds(sourceProjectId)

    await this.labelsRepository.insertMany(projectId, seeds)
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

    await this.assertUnderLimit(projectId)

    try {
      const label = await this.labelsRepository.insert(projectId, {
        name,
        nameKey: toNameKey(name),
        color,
      })

      const event: LabelChangedPayload = { projectId, label }

      await emitBusEvent(this.eventEmitter, LABEL_BUS_EVENT.CREATED, event)

      return { label }
    } catch (error) {
      this.rethrowNameTaken(error)
    }
  }

  async change(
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
        nameKey: toOptionalNameKey(name),
        color,
      })

      const event: LabelChangedPayload = { projectId, label }

      await emitBusEvent(this.eventEmitter, LABEL_BUS_EVENT.UPDATED, event)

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
      const label = await this.labelsRepository.selectIdInProject(projectId, id)

      if (!label) throw new NotFoundException(LABEL_NOT_FOUND_MESSAGE)

      const attachedCount = await this.labelsRepository.countOfLabel(id)

      await this.labelsRepository.delete(id, projectId)

      return attachedCount
    })

    const event: LabelDeletedPayload = { projectId, labelId: id, taskCount }

    await emitBusEvent(this.eventEmitter, LABEL_BUS_EVENT.DELETED, event)
  }

  private async assertUnderLimit(projectId: string): Promise<void> {
    const count = await this.labelsRepository.countOfProject(projectId)

    if (count < LABELS_PER_PROJECT_MAX) return

    throw new ConflictException({
      message: LABELS_LIMIT_MESSAGE,
      code: ERROR_CODE.LABELS_LIMIT,
    })
  }

  private rethrowNameTaken(error: unknown): never {
    if (!isUniqueConstraintError(error)) throw error

    throw new ConflictException({
      message: LABEL_NAME_TAKEN_MESSAGE,
      details: { name: FIELD_ERROR_CODE.NAME_TAKEN },
    })
  }
}
