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
  SOCKET_EVENT,
  STATUS_CATEGORY,
  TASK_EVENT_TYPE,
  type CreateStatusRequest,
  type StatusCategory,
  type StatusPositionRequest,
  type StatusesResponse,
  type StatusResponse,
  type UpdateStatusRequest,
} from '@atrium/shared'
import { RealtimeService } from '@modules/realtime'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TaskHistoryService } from '@modules/tracker/tasks/history'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService, type Prisma } from '@common/prisma'
import { isClosedCategory, withInitialRanks } from '@shared/utils'
import {
  AFTER_INVALID_MESSAGE,
  DEFAULT_STATUSES,
  MOVE_TARGET_SELECT,
  MOVE_TO_INVALID_MESSAGE,
  MOVE_TO_REQUIRED_MESSAGE,
  NEW_TASK_CATEGORIES,
  NEW_TASK_STATUS_SELECT,
  RANKED_STATUS_SELECT,
  STATUS_NOT_FOUND_MESSAGE,
  STATUS_ORDER,
  STATUS_REQUIRED_MESSAGE,
  STATUS_SEED_SELECT,
  STATUS_SELECT,
} from './statuses.constants'
import type {
  MoveTarget,
  NewTaskStatus,
  StatusRow,
  StatusSeed,
} from './statuses.types'
import { hasRequiredStatuses, planMove } from './statuses.utils'

@Injectable()
export class StatusesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly taskHistoryService: TaskHistoryService,
    private readonly realtimeService: RealtimeService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<StatusesResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const statuses = await this.findAll(projectId)

    return { statuses }
  }

  findAll(projectId: string): Promise<StatusRow[]> {
    return this.prisma.status.findMany({
      where: { projectId },
      select: STATUS_SELECT,
      orderBy: [...STATUS_ORDER],
    })
  }

  findByIds(projectId: string, statusIds: readonly string[]): Promise<StatusRow[]> {
    return this.prisma.status.findMany({
      where: { id: { in: [...statusIds] }, projectId },
      select: STATUS_SELECT,
    })
  }

  async findCategory(
    projectId: string,
    statusId: string,
    client: Pick<Prisma.TransactionClient, 'status'> = this.prisma,
  ): Promise<StatusCategory | null> {
    const status = await client.status.findFirst({
      where: { id: statusId, projectId },
      select: { category: true },
    })

    return status?.category ?? null
  }

  async findNewTaskStatus(
    projectId: string,
    client: Pick<Prisma.TransactionClient, 'status'> = this.prisma,
  ): Promise<NewTaskStatus | null> {
    const newTaskStatus =
      (await this.findFirstOf(client, projectId, NEW_TASK_CATEGORIES)) ??
      (await this.findFirstOf(client, projectId, OPEN_STATUS_CATEGORIES))

    if (!newTaskStatus) return null

    return { statusId: newTaskStatus.id, category: newTaskStatus.category }
  }

  async createDefaults(
    projectId: string,
    client: Pick<Prisma.TransactionClient, 'status'> = this.prisma,
  ): Promise<void> {
    await this.createRanked(client, projectId, DEFAULT_STATUSES)
  }

  async copy(
    sourceProjectId: string,
    projectId: string,
    client: Pick<Prisma.TransactionClient, 'status'> = this.prisma,
  ): Promise<void> {
    const seeds = await client.status.findMany({
      where: { projectId: sourceProjectId },
      select: STATUS_SEED_SELECT,
      orderBy: [...STATUS_ORDER],
    })

    await this.createRanked(client, projectId, seeds)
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

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.STATUS_CREATED, {
      projectId,
      status,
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

    const { status, isCategoryChanged } = await this.prisma.$transaction(
      async (transaction) => {
        const currentStatus = await transaction.status.findFirst({
          where: { id, projectId },
          select: { category: true },
        })

        if (!currentStatus) throw new NotFoundException(STATUS_NOT_FOUND_MESSAGE)

        const { category } = body

        const isCategoryChanged =
          category !== undefined && category !== currentStatus.category

        if (isCategoryChanged) {
          await this.assertRequiredStatuses(transaction, projectId, id, category)
        }

        const updatedStatus = await transaction.status.update({
          where: { id, projectId },
          data: body,
          select: STATUS_SELECT,
        })

        if (isCategoryChanged) {
          await this.syncClosedAt(transaction, id, category)
        }

        return { status: updatedStatus, isCategoryChanged }
      },
    )

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.STATUS_UPDATED, {
      projectId,
      status,
    })

    if (isCategoryChanged) this.realtimeService.publishResync(projectId)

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

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.STATUS_MOVED, {
      projectId,
      status,
      afterId,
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

    const movedCount = await this.prisma.$transaction(async (transaction) => {
      const currentStatus = await transaction.status.findFirst({
        where: { id, projectId },
        select: MOVE_TARGET_SELECT,
      })

      if (!currentStatus) throw new NotFoundException(STATUS_NOT_FOUND_MESSAGE)

      const targetStatus =
        moveTo === undefined
          ? null
          : await this.findMoveTarget(transaction, projectId, id, moveTo)

      await this.assertRequiredStatuses(transaction, projectId, id, null)

      const tasks = await transaction.task.findMany({
        where: { statusId: id },
        select: { id: true },
      })

      if (tasks.length > 0) {
        await this.moveTasks(
          transaction,
          tasks.map(({ id: taskId }) => taskId),
          currentStatus,
          targetStatus,
          userId,
        )
      }

      await transaction.status.delete({ where: { id, projectId } })

      return tasks.length
    })

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.STATUS_DELETED, {
      projectId,
      statusId: id,
      moveTo: moveTo ?? null,
    })

    if (movedCount > 0) this.realtimeService.publishResync(projectId)
  }

  private async moveTasks(
    transaction: Pick<Prisma.TransactionClient, 'task' | 'taskEvent'>,
    taskIds: readonly string[],
    source: MoveTarget,
    targetStatus: MoveTarget | null,
    actorId: string,
  ): Promise<void> {
    if (!targetStatus) {
      throw new BadRequestException({
        message: MOVE_TO_REQUIRED_MESSAGE,
        details: { moveTo: FIELD_ERROR_CODE.REQUIRED },
      })
    }

    await transaction.task.updateMany({
      where: { statusId: source.id },
      data: { statusId: targetStatus.id },
    })

    await this.syncClosedAt(transaction, targetStatus.id, targetStatus.category)

    await this.taskHistoryService.record(
      taskIds.map((taskId) => ({
        taskId,
        actorId,
        type: TASK_EVENT_TYPE.STATUS_CHANGED,
        before: { statusId: source.id, category: source.category },
        after: { statusId: targetStatus.id, category: targetStatus.category },
      })),
      transaction,
    )
  }

  private async syncClosedAt(
    transaction: Pick<Prisma.TransactionClient, 'task'>,
    statusId: string,
    category: StatusCategory,
  ): Promise<void> {
    if (isClosedCategory(category)) {
      await transaction.task.updateMany({
        where: { statusId, closedAt: null },
        data: { closedAt: new Date() },
      })

      return
    }

    await transaction.task.updateMany({
      where: { statusId, closedAt: { not: null } },
      data: { closedAt: null },
    })
  }

  private findFirstOf(
    client: Pick<Prisma.TransactionClient, 'status'>,
    projectId: string,
    categories: readonly StatusCategory[],
  ) {
    return client.status.findFirst({
      where: { projectId, category: { in: [...categories] } },
      select: NEW_TASK_STATUS_SELECT,
      orderBy: [...STATUS_ORDER],
    })
  }

  private async createRanked(
    client: Pick<Prisma.TransactionClient, 'status'>,
    projectId: string,
    seeds: readonly StatusSeed[],
  ): Promise<void> {
    await client.status.createMany({
      data: withInitialRanks(seeds).map((seed) => ({ ...seed, projectId })),
    })
  }

  private async findProjectIdForWriting(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<string> {
    const { id } = await this.projectAccessService.findForWrite(context, userId, key)

    return id
  }

  private async findMoveTarget(
    transaction: Pick<Prisma.TransactionClient, 'status'>,
    projectId: string,
    id: string,
    moveTo: string,
  ): Promise<MoveTarget> {
    const targetStatus =
      moveTo === id
        ? null
        : await transaction.status.findFirst({
            where: { id: moveTo, projectId },
            select: MOVE_TARGET_SELECT,
          })

    if (targetStatus) return targetStatus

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
