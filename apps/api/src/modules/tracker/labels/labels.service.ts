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
} from '@common/prisma'
import { LABEL_ORDER, LABEL_SELECT } from '@shared/constants'
import {
  LABEL_NAME_TAKEN_MESSAGE,
  LABEL_NOT_FOUND_MESSAGE,
} from './labels.constants'
import { toNameKey } from './labels.utils'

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
