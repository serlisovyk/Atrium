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
  SPRINT_STATE,
  SPRINTS_PER_PROJECT_MAX,
  type CompleteSprintRequest,
  type CreateSprintRequest,
  type SprintResponse,
  type SprintState,
  type SprintsResponse,
  type UpdateSprintRequest,
} from '@atrium/shared'
import { ProjectsService } from '@modules/tracker/projects'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { SPRINT_BUS_EVENT } from '@shared/constants'
import { SprintsRepository } from './sprints.repository'
import {
  areSprintDatesInOrder,
  toChangedSprintDate,
  toDefaultSprintName,
  toSprint,
  toSprintDate,
  toToday,
} from './sprints.utils'
import {
  SPRINT_ALREADY_ACTIVE_MESSAGE,
  SPRINT_DATES_ORDER_MESSAGE,
  SPRINT_MOVE_TO_MESSAGE,
  SPRINT_NOT_FOUND_MESSAGE,
  SPRINT_NOT_OPEN_MESSAGE,
  SPRINT_STATE_MESSAGE,
  SPRINTS_DISABLED_MESSAGE,
  SPRINTS_LIMIT_MESSAGE,
} from './sprints.constants'
import type {
  SprintCreatedPayload,
  SprintDeletedPayload,
  SprintRefRow,
  SprintRow,
  SprintsProject,
  SprintUpdatedPayload,
} from './sprints.types'

@Injectable()
export class SprintsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sprintsRepository: SprintsRepository,
    private readonly projectAccessService: ProjectAccessService,
    private readonly projectsService: ProjectsService,
    private readonly taskCascadeService: TaskCascadeService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<SprintsResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const rows = await this.sprintsRepository.selectOfProject(projectId)

    return { sprints: rows.map(toSprint) }
  }

  async hasActive(projectId: string): Promise<boolean> {
    const count = await this.sprintsRepository.countActive(projectId)

    const hasActive = count > 0

    return hasActive
  }

  findOne(projectId: string, id: string): Promise<SprintRow | null> {
    return this.sprintsRepository.selectInProject(projectId, id)
  }

  findActive(projectId: string): Promise<SprintRow | null> {
    return this.sprintsRepository.selectActive(projectId)
  }

  findLatestCompleted(projectId: string, size: number): Promise<SprintRow[]> {
    return this.sprintsRepository.selectLatestCompleted(projectId, size)
  }

  findRefs(
    projectId: string,
    sprintIds: readonly string[],
  ): Promise<SprintRefRow[]> {
    return this.sprintsRepository.selectRefs(projectId, sprintIds)
  }

  async create(
    context: WorkspaceContext,
    userId: string,
    key: string,
    request: CreateSprintRequest,
  ): Promise<SprintResponse> {
    const { name, goal, startDate, endDate } = request

    const projectId = await this.findWritableProjectId(context, userId, key)

    const row = await this.prisma.runTransaction(async () => {
      const number = await this.projectsService.nextSprintNumber(projectId)

      await this.assertUnderLimit(projectId)

      return this.sprintsRepository.insert({
        projectId,
        number,
        name: name ?? toDefaultSprintName(number),
        goal,
        startDate: toSprintDate(startDate),
        endDate: toSprintDate(endDate),
      })
    })

    const sprint = toSprint(row)

    const event: SprintCreatedPayload = { projectId, sprint }

    await this.eventEmitter.emitAsync(SPRINT_BUS_EVENT.CREATED, event)

    return { sprint }
  }

  async change(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
    request: UpdateSprintRequest,
  ): Promise<SprintResponse> {
    const { name, goal, startDate, endDate } = request

    const projectId = await this.findWritableProjectId(context, userId, key)

    const stored = await this.findInState(projectId, id, SPRINT_STATE.PLANNED)

    const nextStart = toSprintDate(startDate)
    const nextEnd = toSprintDate(endDate)

    const isInOrder = areSprintDatesInOrder(
      toChangedSprintDate(nextStart, stored.startDate),
      toChangedSprintDate(nextEnd, stored.endDate),
    )

    if (!isInOrder) {
      throw new BadRequestException({
        message: SPRINT_DATES_ORDER_MESSAGE,
        details: { endDate: FIELD_ERROR_CODE.MISMATCH },
      })
    }

    const row = await this.sprintsRepository.update(id, projectId, {
      name,
      goal,
      startDate: nextStart,
      endDate: nextEnd,
    })

    const sprint = toSprint(row)

    const event: SprintUpdatedPayload = { projectId, sprint, movedCount: 0 }

    await this.eventEmitter.emitAsync(SPRINT_BUS_EVENT.UPDATED, event)

    return { sprint }
  }

  async start(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
  ): Promise<SprintResponse> {
    const projectId = await this.findWritableProjectId(context, userId, key)

    const row = await this.prisma.runTransaction(async () => {
      await this.projectsService.takeLock(projectId)

      const stored = await this.findInState(projectId, id, SPRINT_STATE.PLANNED)

      const activeCount = await this.sprintsRepository.countActive(projectId)

      if (activeCount > 0) {
        throw new ConflictException({
          message: SPRINT_ALREADY_ACTIVE_MESSAGE,
          code: ERROR_CODE.SPRINT_ALREADY_ACTIVE,
        })
      }

      const startPoints = await this.taskCascadeService.sumPoints(id)

      return this.sprintsRepository.updateStateToActive(
        id,
        projectId,
        startPoints,
        stored.startDate ?? toToday(new Date()),
      )
    })

    const sprint = toSprint(row)

    const event: SprintUpdatedPayload = { projectId, sprint, movedCount: 0 }

    await this.eventEmitter.emitAsync(SPRINT_BUS_EVENT.UPDATED, event)

    return { sprint }
  }

  async complete(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
    request: CompleteSprintRequest,
  ): Promise<SprintResponse> {
    const { moveTo } = request

    const projectId = await this.findWritableProjectId(context, userId, key)

    const { row, movedCount } = await this.prisma.runTransaction(async () => {
      await this.projectsService.takeLock(projectId)

      await this.findInState(projectId, id, SPRINT_STATE.ACTIVE)

      await this.assertMoveTarget(projectId, moveTo)

      const completedPoints = await this.taskCascadeService.sumDonePoints(id)

      const movedCount = await this.taskCascadeService.moveOpenTasks(
        id,
        moveTo,
        userId,
      )

      const row = await this.sprintsRepository.updateStateToCompleted(
        id,
        projectId,
        completedPoints,
      )

      return { row, movedCount }
    })

    const sprint = toSprint(row)

    const event: SprintUpdatedPayload = { projectId, sprint, movedCount }

    await this.eventEmitter.emitAsync(SPRINT_BUS_EVENT.UPDATED, event)

    return { sprint }
  }

  async remove(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
  ): Promise<void> {
    const projectId = await this.findWritableProjectId(context, userId, key)

    const movedCount = await this.prisma.runTransaction(async () => {
      await this.findInState(projectId, id, SPRINT_STATE.PLANNED)

      const count = await this.taskCascadeService.clearSprint(id, userId)

      await this.sprintsRepository.delete(id, projectId)

      return count
    })

    const event: SprintDeletedPayload = { projectId, sprintId: id, movedCount }

    await this.eventEmitter.emitAsync(SPRINT_BUS_EVENT.DELETED, event)
  }

  async assertAssignable(project: SprintsProject, sprintId: string): Promise<void> {
    this.assertEnabled(project.sprintsEnabled)

    const count = await this.sprintsRepository.countOpen(project.id, sprintId)

    if (count > 0) return

    throw new BadRequestException({
      message: SPRINT_NOT_OPEN_MESSAGE,
      details: { sprintId: FIELD_ERROR_CODE.INVALID },
    })
  }

  private async findWritableProjectId(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<string> {
    const { id, sprintsEnabled } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    this.assertEnabled(sprintsEnabled)

    return id
  }

  private assertEnabled(isEnabled: boolean): void {
    if (isEnabled) return

    throw new ConflictException({
      message: SPRINTS_DISABLED_MESSAGE,
      code: ERROR_CODE.SPRINTS_DISABLED,
    })
  }

  private async assertMoveTarget(
    projectId: string,
    moveTo: string | null,
  ): Promise<void> {
    if (moveTo === null) return

    const count = await this.sprintsRepository.countPlanned(projectId, moveTo)

    if (count > 0) return

    throw new BadRequestException({
      message: SPRINT_MOVE_TO_MESSAGE,
      details: { moveTo: FIELD_ERROR_CODE.INVALID },
    })
  }

  private async findInState(
    projectId: string,
    id: string,
    state: SprintState,
  ): Promise<SprintRow> {
    const row = await this.sprintsRepository.selectInProject(projectId, id)

    if (!row) throw new NotFoundException(SPRINT_NOT_FOUND_MESSAGE)

    if (row.state === state) return row

    throw new ConflictException({
      message: SPRINT_STATE_MESSAGE,
      code: ERROR_CODE.SPRINT_STATE,
    })
  }

  private async assertUnderLimit(projectId: string): Promise<void> {
    const count = await this.sprintsRepository.countOfProject(projectId)

    if (count < SPRINTS_PER_PROJECT_MAX) return

    throw new ConflictException({
      message: SPRINTS_LIMIT_MESSAGE,
      code: ERROR_CODE.SPRINTS_LIMIT,
    })
  }
}
