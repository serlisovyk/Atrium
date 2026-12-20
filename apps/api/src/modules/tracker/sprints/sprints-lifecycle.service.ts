import { BadRequestException, ConflictException, Injectable } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  ERROR_CODE,
  FIELD_ERROR_CODE,
  SPRINT_STATE,
  type CompleteSprintRequest,
  type SprintResponse,
} from '@atrium/shared'
import { ProjectsService } from '@modules/tracker/projects'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { emitBusEvent } from '@common/events'
import { PrismaService } from '@common/prisma'
import { SPRINT_BUS_EVENT } from '@shared/constants'
import { SprintsService } from './sprints.service'
import { SprintsRepository } from './sprints.repository'
import { toSprint, toToday } from './sprints.utils'
import {
  SPRINT_ALREADY_ACTIVE_MESSAGE,
  SPRINT_MOVE_TO_MESSAGE,
} from './sprints.constants'
import type { SprintUpdatedPayload } from './sprints.types'

@Injectable()
export class SprintsLifecycleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sprintsRepository: SprintsRepository,
    private readonly projectsService: ProjectsService,
    private readonly taskCascadeService: TaskCascadeService,
    private readonly eventEmitter: EventEmitter2,
    private readonly sprintsService: SprintsService,
  ) {}

  async start(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
  ): Promise<SprintResponse> {
    const projectId = await this.sprintsService.findWritableProjectId(
      context,
      userId,
      key,
    )

    const row = await this.prisma.runTransaction(async () => {
      await this.projectsService.takeLock(projectId)

      const stored = await this.sprintsService.findInState(
        projectId,
        id,
        SPRINT_STATE.PLANNED,
      )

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

    await emitBusEvent(this.eventEmitter, SPRINT_BUS_EVENT.UPDATED, event)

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

    const projectId = await this.sprintsService.findWritableProjectId(
      context,
      userId,
      key,
    )

    const { row, movedCount } = await this.prisma.runTransaction(async () => {
      await this.projectsService.takeLock(projectId)

      await this.sprintsService.findInState(projectId, id, SPRINT_STATE.ACTIVE)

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

    await emitBusEvent(this.eventEmitter, SPRINT_BUS_EVENT.UPDATED, event)

    return { sprint }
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
}
