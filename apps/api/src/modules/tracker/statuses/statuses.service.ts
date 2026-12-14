import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import {
  DEFAULT_STATUSES,
  ERROR_CODE,
  FIELD_ERROR_CODE,
  OPEN_STATUS_CATEGORIES,
  rankBetween,
  SOCKET_EVENT,
  STATUS_CATEGORY,
  type CreateStatusRequest,
  type Language,
  type StatusCategory,
  type StatusPositionRequest,
  type StatusesResponse,
  type StatusResponse,
  type UpdateStatusRequest,
} from '@atrium/shared'
import { RealtimeService } from '@modules/realtime'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { withInitialRanks } from '@shared/utils'
import { hasRequiredStatuses, planMove } from './statuses.utils'
import {
  AFTER_INVALID_MESSAGE,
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

@Injectable()
export class StatusesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly taskCascadeService: TaskCascadeService,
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
    return this.prisma.db.status.findMany({
      where: { projectId },
      select: STATUS_SELECT,
      orderBy: [...STATUS_ORDER],
    })
  }

  findOfProjects(projectIds: readonly string[]): Promise<StatusRow[]> {
    return this.prisma.db.status.findMany({
      where: { projectId: { in: [...projectIds] } },
      select: STATUS_SELECT,
    })
  }

  findByIds(projectId: string, statusIds: readonly string[]): Promise<StatusRow[]> {
    return this.prisma.db.status.findMany({
      where: { id: { in: [...statusIds] }, projectId },
      select: STATUS_SELECT,
    })
  }

  async findCategory(
    projectId: string,
    statusId: string,
  ): Promise<StatusCategory | null> {
    const status = await this.prisma.db.status.findFirst({
      where: { id: statusId, projectId },
      select: { category: true },
    })

    return status?.category ?? null
  }

  async findNewTaskStatus(projectId: string): Promise<NewTaskStatus | null> {
    const newTaskStatus =
      (await this.findFirstOf(projectId, NEW_TASK_CATEGORIES)) ??
      (await this.findFirstOf(projectId, OPEN_STATUS_CATEGORIES))

    if (!newTaskStatus) return null

    return { statusId: newTaskStatus.id, category: newTaskStatus.category }
  }

  async createDefaults(projectId: string, language: Language): Promise<void> {
    await this.createRanked(projectId, DEFAULT_STATUSES[language])
  }

  async copy(sourceProjectId: string, projectId: string): Promise<void> {
    const seeds = await this.prisma.db.status.findMany({
      where: { projectId: sourceProjectId },
      select: STATUS_SEED_SELECT,
      orderBy: [...STATUS_ORDER],
    })

    await this.createRanked(projectId, seeds)
  }

  async create(
    context: WorkspaceContext,
    userId: string,
    key: string,
    body: CreateStatusRequest,
  ): Promise<StatusResponse> {
    const projectId = await this.findProjectIdForWriting(context, userId, key)

    const lastStatus = await this.prisma.db.status.findFirst({
      where: { projectId },
      select: { rank: true },
      orderBy: [{ rank: 'desc' }, { id: 'desc' }],
    })

    const status = await this.prisma.db.status.create({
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

    const { status, isCategoryChanged } = await this.prisma.runTransaction(
      async () => {
        const currentStatus = await this.prisma.db.status.findFirst({
          where: { id, projectId },
          select: { category: true },
        })

        if (!currentStatus) throw new NotFoundException(STATUS_NOT_FOUND_MESSAGE)

        const { category } = body

        const isCategoryChanged =
          category !== undefined && category !== currentStatus.category

        if (isCategoryChanged) {
          await this.assertRequiredStatuses(projectId, id, category)
        }

        const updatedStatus = await this.prisma.db.status.update({
          where: { id, projectId },
          data: body,
          select: STATUS_SELECT,
        })

        if (isCategoryChanged) {
          await this.taskCascadeService.syncClosedAt(id, category)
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

    const status = await this.prisma.runTransaction(async () => {
      const siblings = await this.prisma.db.status.findMany({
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
          this.prisma.db.status.update({
            where: { id: renumberedId, projectId },
            data: { rank },
          }),
        ),
      )

      return this.prisma.db.status.update({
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

    const movedCount = await this.prisma.runTransaction(async () => {
      const currentStatus = await this.prisma.db.status.findFirst({
        where: { id, projectId },
        select: MOVE_TARGET_SELECT,
      })

      if (!currentStatus) throw new NotFoundException(STATUS_NOT_FOUND_MESSAGE)

      const targetStatus = await this.findMoveTarget(projectId, id, moveTo)

      await this.assertRequiredStatuses(projectId, id, null)

      const taskIds = await this.taskCascadeService.findIdsInStatus(id)

      if (taskIds.length > 0) {
        await this.moveTasks(taskIds, currentStatus, targetStatus, userId)
      }

      await this.prisma.db.status.delete({ where: { id, projectId } })

      return taskIds.length
    })

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.STATUS_DELETED, {
      projectId,
      statusId: id,
      moveTo: moveTo ?? null,
    })

    if (movedCount > 0) this.realtimeService.publishResync(projectId)
  }

  private async moveTasks(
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

    await this.taskCascadeService.moveToStatus(
      taskIds,
      source,
      targetStatus,
      actorId,
    )
  }

  private findFirstOf(projectId: string, categories: readonly StatusCategory[]) {
    return this.prisma.db.status.findFirst({
      where: { projectId, category: { in: [...categories] } },
      select: NEW_TASK_STATUS_SELECT,
      orderBy: [...STATUS_ORDER],
    })
  }

  private async createRanked(
    projectId: string,
    seeds: readonly StatusSeed[],
  ): Promise<void> {
    await this.prisma.db.status.createMany({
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
    projectId: string,
    id: string,
    moveTo: string | undefined,
  ): Promise<MoveTarget | null> {
    if (moveTo === undefined) return null

    const targetStatus = await this.findOtherStatus(projectId, id, moveTo)

    if (targetStatus) return targetStatus

    throw new BadRequestException({
      message: MOVE_TO_INVALID_MESSAGE,
      details: { moveTo: FIELD_ERROR_CODE.INVALID },
    })
  }

  private async findOtherStatus(
    projectId: string,
    id: string,
    otherId: string,
  ): Promise<MoveTarget | null> {
    if (otherId === id) return null

    return this.prisma.db.status.findFirst({
      where: { id: otherId, projectId },
      select: MOVE_TARGET_SELECT,
    })
  }

  private async assertRequiredStatuses(
    projectId: string,
    changedId: string,
    replacement: StatusCategory | null,
  ): Promise<void> {
    const otherStatusesWhere = { projectId, id: { not: changedId } }

    const [openCount, doneCount] = await Promise.all([
      this.prisma.db.status.count({
        where: {
          ...otherStatusesWhere,
          category: { in: [...OPEN_STATUS_CATEGORIES] },
        },
      }),
      this.prisma.db.status.count({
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
