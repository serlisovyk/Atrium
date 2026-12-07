import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import {
  ERROR_CODE,
  FIELD_ERROR_CODE,
  OPEN_STATUS_CATEGORIES,
  rankBetween,
  STATUS_CATEGORY,
  type CreateStatusRequest,
  type StatusCategory,
  type StatusPositionRequest,
  type StatusesResponse,
  type StatusResponse,
  type UpdateStatusRequest,
} from '@atrium/shared'
import { PrismaService, type Prisma } from '@common/prisma'
import { ProjectsService } from '@modules/projects'
import type { WorkspaceContext } from '@modules/workspaces'
import { STATUS_ORDER } from '@shared/constants'
import {
  AFTER_INVALID_MESSAGE,
  MOVE_TO_INVALID_MESSAGE,
  RANKED_STATUS_SELECT,
  STATUS_NOT_FOUND_MESSAGE,
  STATUS_REQUIRED_MESSAGE,
  STATUS_SELECT,
} from './statuses.constants'
import { hasRequiredStatuses, planMove } from './statuses.utils'

@Injectable()
export class StatusesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsService: ProjectsService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<StatusesResponse> {
    const { id: projectId } = await this.projectsService.findVisible(
      context,
      userId,
      key,
    )

    const statuses = await this.prisma.status.findMany({
      where: { projectId },
      select: STATUS_SELECT,
      orderBy: [...STATUS_ORDER],
    })

    return { statuses }
  }

  async create(
    context: WorkspaceContext,
    userId: string,
    key: string,
    body: CreateStatusRequest,
  ): Promise<StatusResponse> {
    const projectId = await this.findProjectIdForWriting(context, userId, key)

    const lastStatus = await this.prisma.status.findFirst({
      where: { projectId },
      select: { rank: true },
      orderBy: [{ rank: 'desc' }, { id: 'desc' }],
    })

    const status = await this.prisma.status.create({
      data: {
        ...body,
        projectId,
        rank: rankBetween(lastStatus?.rank ?? null, null),
      },
      select: STATUS_SELECT,
    })

    return { status }
  }

  async update(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
    body: UpdateStatusRequest,
  ): Promise<StatusResponse> {
    const projectId = await this.findProjectIdForWriting(context, userId, key)

    const status = await this.prisma.$transaction(async (transaction) => {
      const currentStatus = await transaction.status.findFirst({
        where: { id, projectId },
        select: { category: true },
      })

      if (!currentStatus) throw new NotFoundException(STATUS_NOT_FOUND_MESSAGE)

      const { category } = body

      if (category && category !== currentStatus.category) {
        await this.assertRequiredStatuses(transaction, projectId, id, category)
      }

      return transaction.status.update({
        where: { id, projectId },
        data: body,
        select: STATUS_SELECT,
      })
    })

    return { status }
  }

  async move(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
    { afterId }: StatusPositionRequest,
  ): Promise<StatusResponse> {
    const projectId = await this.findProjectIdForWriting(context, userId, key)

    const status = await this.prisma.$transaction(async (transaction) => {
      const siblings = await transaction.status.findMany({
        where: { projectId },
        select: RANKED_STATUS_SELECT,
        orderBy: [...STATUS_ORDER],
      })

      if (!siblings.some((sibling) => sibling.id === id)) {
        throw new NotFoundException(STATUS_NOT_FOUND_MESSAGE)
      }

      const plan = planMove(siblings, id, afterId)

      if (!plan) {
        throw new BadRequestException({
          message: AFTER_INVALID_MESSAGE,
          details: { afterId: FIELD_ERROR_CODE.INVALID },
        })
      }

      await Promise.all(
        plan.renumbered.map(({ id: renumberedId, rank }) =>
          transaction.status.update({
            where: { id: renumberedId, projectId },
            data: { rank },
          }),
        ),
      )

      return transaction.status.update({
        where: { id, projectId },
        data: { rank: plan.rank },
        select: STATUS_SELECT,
      })
    })

    return { status }
  }

  async remove(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
    moveTo: string | undefined,
  ): Promise<void> {
    const projectId = await this.findProjectIdForWriting(context, userId, key)

    await this.prisma.$transaction(async (transaction) => {
      const currentStatus = await transaction.status.findFirst({
        where: { id, projectId },
        select: { id: true },
      })

      if (!currentStatus) throw new NotFoundException(STATUS_NOT_FOUND_MESSAGE)

      if (moveTo !== undefined) {
        await this.assertMoveTo(transaction, projectId, id, moveTo)
      }

      await this.assertRequiredStatuses(transaction, projectId, id, null)

      await transaction.status.delete({ where: { id, projectId } })
    })
  }

  private async findProjectIdForWriting(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<string> {
    const { id } = await this.projectsService.findForWrite(context, userId, key)

    return id
  }

  private async assertMoveTo(
    transaction: Pick<Prisma.TransactionClient, 'status'>,
    projectId: string,
    id: string,
    moveTo: string,
  ): Promise<void> {
    const targetStatus =
      moveTo === id
        ? null
        : await transaction.status.findFirst({
            where: { id: moveTo, projectId },
            select: { id: true },
          })

    if (targetStatus) return

    throw new BadRequestException({
      message: MOVE_TO_INVALID_MESSAGE,
      details: { moveTo: FIELD_ERROR_CODE.INVALID },
    })
  }

  private async assertRequiredStatuses(
    transaction: Pick<Prisma.TransactionClient, 'status'>,
    projectId: string,
    changedId: string,
    replacement: StatusCategory | null,
  ): Promise<void> {
    const otherStatusesWhere = { projectId, id: { not: changedId } }

    const [openCount, doneCount] = await Promise.all([
      transaction.status.count({
        where: {
          ...otherStatusesWhere,
          category: { in: [...OPEN_STATUS_CATEGORIES] },
        },
      }),
      transaction.status.count({
        where: { ...otherStatusesWhere, category: STATUS_CATEGORY.DONE },
      }),
    ])

    if (hasRequiredStatuses({ openCount, doneCount, replacement })) return

    throw new ConflictException({
      message: STATUS_REQUIRED_MESSAGE,
      code: ERROR_CODE.STATUS_REQUIRED,
    })
  }
}
