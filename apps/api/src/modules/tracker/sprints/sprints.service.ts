import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import {
  ERROR_CODE,
  FIELD_ERROR_CODE,
  SOCKET_EVENT,
  SPRINT_STATE,
  type CompleteSprintRequest,
  type CreateSprintRequest,
  type SprintResponse,
  type SprintState,
  type SprintsResponse,
  type UpdateSprintRequest,
} from '@atrium/shared'
import { RealtimeService } from '@modules/realtime'
import { ProjectsService } from '@modules/tracker/projects'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService, type DbClient } from '@common/prisma'
import {
  areSprintDatesInOrder,
  toDefaultSprintName,
  toSprint,
  toSprintDate,
  toToday,
} from './sprints.utils'
import {
  SPRINT_ALREADY_ACTIVE_MESSAGE,
  SPRINT_MOVE_TO_MESSAGE,
  SPRINT_NOT_FOUND_MESSAGE,
  SPRINT_NOT_OPEN_MESSAGE,
  SPRINT_ORDER,
  SPRINT_REF_SELECT,
  SPRINT_SELECT,
  SPRINT_STATE_MESSAGE,
  SPRINTS_DISABLED_MESSAGE,
} from './sprints.constants'
import type { SprintRefRow, SprintRow, SprintsProject } from './sprints.types'

@Injectable()
export class SprintsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly projectsService: ProjectsService,
    private readonly taskCascadeService: TaskCascadeService,
    private readonly realtimeService: RealtimeService,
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

    const rows = await this.prisma.sprint.findMany({
      where: { projectId },
      select: SPRINT_SELECT,
      orderBy: [...SPRINT_ORDER],
    })

    return { sprints: rows.map(toSprint) }
  }

  async hasActive(projectId: string): Promise<boolean> {
    const count = await this.prisma.sprint.count({
      where: { projectId, state: SPRINT_STATE.ACTIVE },
    })

    const hasActive = count > 0

    return hasActive
  }

  findOne(projectId: string, id: string): Promise<SprintRow | null> {
    return this.prisma.sprint.findFirst({
      where: { id, projectId },
      select: SPRINT_SELECT,
    })
  }

  findActive(projectId: string): Promise<SprintRow | null> {
    return this.prisma.sprint.findFirst({
      where: { projectId, state: SPRINT_STATE.ACTIVE },
      select: SPRINT_SELECT,
    })
  }

  findLatestCompleted(projectId: string, size: number): Promise<SprintRow[]> {
    return this.prisma.sprint.findMany({
      where: { projectId, state: SPRINT_STATE.COMPLETED },
      select: SPRINT_SELECT,
      orderBy: [{ number: 'desc' }],
      take: size,
    })
  }

  findRefs(
    projectId: string,
    sprintIds: readonly string[],
  ): Promise<SprintRefRow[]> {
    return this.prisma.sprint.findMany({
      where: { id: { in: [...sprintIds] }, projectId },
      select: SPRINT_REF_SELECT,
    })
  }

  async create(
    context: WorkspaceContext,
    userId: string,
    key: string,
    request: CreateSprintRequest,
  ): Promise<SprintResponse> {
    const { name, goal, startDate, endDate } = request

    const projectId = await this.findWritableProjectId(context, userId, key)

    const row = await this.prisma.$transaction(async (transaction) => {
      const number = await this.projectsService.nextSprintNumber(
        projectId,
        transaction,
      )

      return transaction.sprint.create({
        data: {
          projectId,
          number,
          name: name ?? toDefaultSprintName(number),
          goal,
          startDate: toSprintDate(startDate),
          endDate: toSprintDate(endDate),
        },
        select: SPRINT_SELECT,
      })
    })

    const sprint = toSprint(row)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.SPRINT_CREATED, {
      projectId,
      sprint,
    })

    return { sprint }
  }

  async update(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
    request: UpdateSprintRequest,
  ): Promise<SprintResponse> {
    const { name, goal, startDate, endDate } = request

    const projectId = await this.findWritableProjectId(context, userId, key)

    const stored = await this.findInState(
      this.prisma,
      projectId,
      id,
      SPRINT_STATE.PLANNED,
    )

    const nextStart = toSprintDate(startDate)
    const nextEnd = toSprintDate(endDate)

    const isInOrder = areSprintDatesInOrder(
      nextStart === undefined ? stored.startDate : nextStart,
      nextEnd === undefined ? stored.endDate : nextEnd,
    )

    if (!isInOrder) {
      throw new BadRequestException({
        message: 'The end of the sprint is before its start',
        details: { endDate: FIELD_ERROR_CODE.MISMATCH },
      })
    }

    const row = await this.prisma.sprint.update({
      where: { id, projectId },
      data: { name, goal, startDate: nextStart, endDate: nextEnd },
      select: SPRINT_SELECT,
    })

    const sprint = toSprint(row)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.SPRINT_UPDATED, {
      projectId,
      sprint,
    })

    return { sprint }
  }

  async start(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
  ): Promise<SprintResponse> {
    const projectId = await this.findWritableProjectId(context, userId, key)

    const row = await this.prisma.$transaction(async (transaction) => {
      await this.projectsService.lock(projectId, transaction)

      const stored = await this.findInState(
        transaction,
        projectId,
        id,
        SPRINT_STATE.PLANNED,
      )

      const activeCount = await transaction.sprint.count({
        where: { projectId, state: SPRINT_STATE.ACTIVE },
      })

      if (activeCount > 0) {
        throw new ConflictException({
          message: SPRINT_ALREADY_ACTIVE_MESSAGE,
          code: ERROR_CODE.SPRINT_ALREADY_ACTIVE,
        })
      }

      const startPoints = await this.taskCascadeService.sumPoints(id, transaction)

      return transaction.sprint.update({
        where: { id, projectId },
        data: {
          state: SPRINT_STATE.ACTIVE,
          startPoints,
          startDate: stored.startDate ?? toToday(new Date()),
        },
        select: SPRINT_SELECT,
      })
    })

    const sprint = toSprint(row)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.SPRINT_UPDATED, {
      projectId,
      sprint,
    })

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

    const { row, movedCount } = await this.prisma.$transaction(
      async (transaction) => {
        await this.projectsService.lock(projectId, transaction)

        await this.findInState(transaction, projectId, id, SPRINT_STATE.ACTIVE)

        await this.assertMoveTarget(transaction, projectId, moveTo)

        const completedPoints = await this.taskCascadeService.sumDonePoints(
          id,
          transaction,
        )

        const movedCount = await this.taskCascadeService.moveOpenTasks(
          id,
          moveTo,
          userId,
          transaction,
        )

        const row = await transaction.sprint.update({
          where: { id, projectId },
          data: { state: SPRINT_STATE.COMPLETED, completedPoints },
          select: SPRINT_SELECT,
        })

        return { row, movedCount }
      },
    )

    const sprint = toSprint(row)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.SPRINT_UPDATED, {
      projectId,
      sprint,
    })

    if (movedCount > 0) this.realtimeService.publishResync(projectId)

    return { sprint }
  }

  async remove(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
  ): Promise<void> {
    const projectId = await this.findWritableProjectId(context, userId, key)

    const movedCount = await this.prisma.$transaction(async (transaction) => {
      await this.findInState(transaction, projectId, id, SPRINT_STATE.PLANNED)

      const count = await this.taskCascadeService.clearSprint(
        id,
        userId,
        transaction,
      )

      await transaction.sprint.delete({ where: { id, projectId } })

      return count
    })

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.SPRINT_DELETED, {
      projectId,
      sprintId: id,
    })

    if (movedCount > 0) this.realtimeService.publishResync(projectId)
  }

  async assertAssignable(project: SprintsProject, sprintId: string): Promise<void> {
    this.assertEnabled(project.sprintsEnabled)

    const count = await this.prisma.sprint.count({
      where: {
        id: sprintId,
        projectId: project.id,
        state: { in: [SPRINT_STATE.PLANNED, SPRINT_STATE.ACTIVE] },
      },
    })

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
    client: DbClient<'sprint'>,
    projectId: string,
    moveTo: string | null,
  ): Promise<void> {
    if (moveTo === null) return

    const count = await client.sprint.count({
      where: { id: moveTo, projectId, state: SPRINT_STATE.PLANNED },
    })

    if (count > 0) return

    throw new BadRequestException({
      message: SPRINT_MOVE_TO_MESSAGE,
      details: { moveTo: FIELD_ERROR_CODE.INVALID },
    })
  }

  private async findInState(
    client: DbClient<'sprint'>,
    projectId: string,
    id: string,
    state: SprintState,
  ): Promise<SprintRow> {
    const row = await client.sprint.findFirst({
      where: { id, projectId },
      select: SPRINT_SELECT,
    })

    if (!row) throw new NotFoundException(SPRINT_NOT_FOUND_MESSAGE)

    if (row.state === state) return row

    throw new ConflictException({
      message: SPRINT_STATE_MESSAGE,
      code: ERROR_CODE.SPRINT_STATE,
    })
  }
}
