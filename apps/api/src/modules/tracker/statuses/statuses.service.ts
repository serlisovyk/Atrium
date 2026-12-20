import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  DEFAULT_STATUSES,
  ERROR_CODE,
  FIELD_ERROR_CODE,
  OPEN_STATUS_CATEGORIES,
  rankBetween,
  STATUSES_PER_PROJECT_MAX,
  type CreateStatusRequest,
  type Language,
  type StatusCategory,
  type StatusPositionRequest,
  type StatusesResponse,
  type StatusResponse,
  type UpdateStatusRequest,
} from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { STATUS_BUS_EVENT } from '@shared/constants'
import { withInitialRanks } from '@shared/utils'
import { StatusesRepository } from './statuses.repository'
import { hasRequiredStatuses, planMove } from './statuses.utils'
import {
  AFTER_INVALID_MESSAGE,
  MOVE_TO_INVALID_MESSAGE,
  MOVE_TO_REQUIRED_MESSAGE,
  NEW_TASK_CATEGORIES,
  STATUS_NOT_FOUND_MESSAGE,
  STATUS_REQUIRED_MESSAGE,
  STATUSES_LIMIT_MESSAGE,
} from './statuses.constants'
import type {
  MoveTarget,
  NewTaskStatus,
  StatusCreatedPayload,
  StatusDeletedPayload,
  StatusMovedPayload,
  StatusRow,
  StatusSeed,
  StatusUpdatedPayload,
} from './statuses.types'

@Injectable()
export class StatusesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly statusesRepository: StatusesRepository,
    private readonly projectAccessService: ProjectAccessService,
    private readonly taskCascadeService: TaskCascadeService,
    private readonly eventEmitter: EventEmitter2,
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
    return this.statusesRepository.selectOfProject(projectId)
  }

  findOfProjects(projectIds: readonly string[]): Promise<StatusRow[]> {
    return this.statusesRepository.selectOfProjects(projectIds)
  }

  findByIds(projectId: string, statusIds: readonly string[]): Promise<StatusRow[]> {
    return this.statusesRepository.selectByIds(projectId, statusIds)
  }

  async findCategory(
    projectId: string,
    statusId: string,
  ): Promise<StatusCategory | null> {
    const status = await this.statusesRepository.selectCategory(projectId, statusId)

    return status?.category ?? null
  }

  async findNewTaskStatus(projectId: string): Promise<NewTaskStatus | null> {
    const preferred = await this.findFirstIn(projectId, NEW_TASK_CATEGORIES)

    if (preferred) return preferred

    return this.findFirstIn(projectId, OPEN_STATUS_CATEGORIES)
  }

  async createDefaults(projectId: string, language: Language): Promise<void> {
    await this.createRanked(projectId, DEFAULT_STATUSES[language])
  }

  async copy(sourceProjectId: string, projectId: string): Promise<void> {
    const seeds = await this.statusesRepository.selectSeeds(sourceProjectId)

    await this.createRanked(projectId, seeds)
  }

  async create(
    context: WorkspaceContext,
    userId: string,
    key: string,
    body: CreateStatusRequest,
  ): Promise<StatusResponse> {
    const projectId = await this.findProjectIdForWriting(context, userId, key)

    await this.assertUnderLimit(projectId)

    const lastStatus = await this.statusesRepository.selectLastRank(projectId)

    const status = await this.statusesRepository.insert(
      projectId,
      body,
      rankBetween(lastStatus?.rank ?? null, null),
    )

    const event: StatusCreatedPayload = { projectId, status }

    await this.eventEmitter.emitAsync(STATUS_BUS_EVENT.CREATED, event)

    return { status }
  }

  async change(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
    body: UpdateStatusRequest,
  ): Promise<StatusResponse> {
    const projectId = await this.findProjectIdForWriting(context, userId, key)

    const { status, isCategoryChanged } = await this.prisma.runTransaction(
      async () => {
        const currentStatus = await this.statusesRepository.selectCategory(
          projectId,
          id,
        )

        if (!currentStatus) throw new NotFoundException(STATUS_NOT_FOUND_MESSAGE)

        const { category } = body

        const isCategoryChanged =
          category !== undefined && category !== currentStatus.category

        if (isCategoryChanged) {
          await this.assertRequiredStatuses(projectId, id, category)
        }

        const updatedStatus = await this.statusesRepository.update(
          id,
          projectId,
          body,
        )

        if (isCategoryChanged) {
          await this.taskCascadeService.syncClosedAt(id, category)
        }

        return { status: updatedStatus, isCategoryChanged }
      },
    )

    const event: StatusUpdatedPayload = { projectId, status, isCategoryChanged }

    await this.eventEmitter.emitAsync(STATUS_BUS_EVENT.UPDATED, event)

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
      const siblings = await this.statusesRepository.selectRanked(projectId)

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

      await this.statusesRepository.updateRanks(projectId, plan.renumbered)

      return this.statusesRepository.updateRank(id, projectId, plan.rank)
    })

    const event: StatusMovedPayload = { projectId, status, afterId }

    await this.eventEmitter.emitAsync(STATUS_BUS_EVENT.MOVED, event)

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
      const currentStatus = await this.statusesRepository.selectMoveTarget(
        projectId,
        id,
      )

      if (!currentStatus) throw new NotFoundException(STATUS_NOT_FOUND_MESSAGE)

      const targetStatus = await this.findMoveTarget(projectId, id, moveTo)

      await this.assertRequiredStatuses(projectId, id, null)

      const taskIds = await this.taskCascadeService.findIdsInStatus(id)

      const holdsTasks =
        taskIds.length > 0 || (await this.taskCascadeService.hasTrashedInStatus(id))

      if (holdsTasks) {
        await this.moveTasks(taskIds, currentStatus, targetStatus, userId)
      }

      await this.statusesRepository.delete(id, projectId)

      return taskIds.length
    })

    const event: StatusDeletedPayload = {
      projectId,
      statusId: id,
      moveTo: moveTo ?? null,
      movedCount,
    }

    await this.eventEmitter.emitAsync(STATUS_BUS_EVENT.DELETED, event)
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

  private async createRanked(
    projectId: string,
    seeds: readonly StatusSeed[],
  ): Promise<void> {
    await this.statusesRepository.insertMany(projectId, withInitialRanks(seeds))
  }

  private async findFirstIn(
    projectId: string,
    categories: readonly StatusCategory[],
  ): Promise<NewTaskStatus | null> {
    const status = await this.statusesRepository.selectFirstInCategories(
      projectId,
      categories,
    )

    if (!status) return null

    return { statusId: status.id, category: status.category }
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

    return this.statusesRepository.selectMoveTarget(projectId, otherId)
  }

  private async assertRequiredStatuses(
    projectId: string,
    changedId: string,
    replacement: StatusCategory | null,
  ): Promise<void> {
    const [openCount, doneCount] = await Promise.all([
      this.statusesRepository.countOpenExcept(projectId, changedId),
      this.statusesRepository.countDoneExcept(projectId, changedId),
    ])

    if (hasRequiredStatuses({ openCount, doneCount, replacement })) return

    throw new ConflictException({
      message: STATUS_REQUIRED_MESSAGE,
      code: ERROR_CODE.STATUS_REQUIRED,
    })
  }

  private async assertUnderLimit(projectId: string): Promise<void> {
    const count = await this.statusesRepository.countOfProject(projectId)

    if (count < STATUSES_PER_PROJECT_MAX) return

    throw new ConflictException({
      message: STATUSES_LIMIT_MESSAGE,
      code: ERROR_CODE.STATUSES_LIMIT,
    })
  }
}
