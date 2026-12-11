import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import {
  FIELD_ERROR_CODE,
  SOCKET_EVENT,
  type CreateLabelRequest,
  type LabelResponse,
  type LabelsResponse,
  type UpdateLabelRequest,
} from '@atrium/shared'
import { RealtimeService } from '@modules/realtime'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import {
  isNotFoundError,
  isUniqueConstraintError,
  PrismaService,
  type Prisma,
} from '@common/prisma'
import { toNameKey } from './labels.utils'
import {
  LABEL_NAME_TAKEN_MESSAGE,
  LABEL_NOT_FOUND_MESSAGE,
  LABEL_ORDER,
  LABEL_SEED_SELECT,
  LABEL_SELECT,
} from './labels.constants'
import type { LabelRow } from './labels.types'

@Injectable()
export class LabelsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly realtimeService: RealtimeService,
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

    const labels = await this.prisma.label.findMany({
      where: { projectId },
      select: LABEL_SELECT,
      orderBy: [...LABEL_ORDER],
    })

    return { labels }
  }

  findByIds(projectId: string, labelIds: readonly string[]): Promise<LabelRow[]> {
    return this.prisma.label.findMany({
      where: { id: { in: [...labelIds] }, projectId },
      select: LABEL_SELECT,
    })
  }

  async areInProject(
    projectId: string,
    labelIds: readonly string[],
    client: Pick<Prisma.TransactionClient, 'label'> = this.prisma,
  ): Promise<boolean> {
    const knownCount = await client.label.count({
      where: { id: { in: [...labelIds] }, projectId },
    })

    return knownCount === labelIds.length
  }

  async replaceTaskLabels(
    taskId: string,
    labelIds: readonly string[],
    client: Pick<Prisma.TransactionClient, 'taskLabel'> = this.prisma,
  ): Promise<void> {
    await client.taskLabel.deleteMany({ where: { taskId } })

    await client.taskLabel.createMany({
      data: labelIds.map((labelId) => ({ taskId, labelId })),
    })
  }

  async copy(
    sourceProjectId: string,
    projectId: string,
    client: Pick<Prisma.TransactionClient, 'label'> = this.prisma,
  ): Promise<void> {
    const seeds = await client.label.findMany({
      where: { projectId: sourceProjectId },
      select: LABEL_SEED_SELECT,
      orderBy: [...LABEL_ORDER],
    })

    await client.label.createMany({
      data: seeds.map((seed) => ({ ...seed, projectId })),
    })
  }

  async create(
    context: WorkspaceContext,
    userId: string,
    key: string,
    { name, color }: CreateLabelRequest,
  ): Promise<LabelResponse> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    try {
      const label = await this.prisma.label.create({
        data: { projectId, name, nameKey: toNameKey(name), color },
        select: LABEL_SELECT,
      })

      this.realtimeService.publishToProject(projectId, SOCKET_EVENT.LABEL_CREATED, {
        projectId,
        label,
      })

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
    { name, color }: UpdateLabelRequest,
  ): Promise<LabelResponse> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    try {
      const label = await this.prisma.label.update({
        where: { id, projectId },
        data: {
          name,
          nameKey: name === undefined ? undefined : toNameKey(name),
          color,
        },
        select: LABEL_SELECT,
      })

      this.realtimeService.publishToProject(projectId, SOCKET_EVENT.LABEL_UPDATED, {
        projectId,
        label,
      })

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

    const taskCount = await this.prisma.$transaction(async (transaction) => {
      const label = await transaction.label.findFirst({
        where: { id, projectId },
        select: { id: true },
      })

      if (!label) throw new NotFoundException(LABEL_NOT_FOUND_MESSAGE)

      const attachedCount = await transaction.taskLabel.count({
        where: { labelId: id },
      })

      await transaction.label.delete({ where: { id, projectId } })

      return attachedCount
    })

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.LABEL_DELETED, {
      projectId,
      labelId: id,
    })

    if (taskCount > 0) this.realtimeService.publishResync(projectId)
  }

  private rethrowNameTaken(error: unknown): never {
    if (!isUniqueConstraintError(error)) throw error

    throw new ConflictException({
      message: LABEL_NAME_TAKEN_MESSAGE,
      details: { name: FIELD_ERROR_CODE.NAME_TAKEN },
    })
  }
}
