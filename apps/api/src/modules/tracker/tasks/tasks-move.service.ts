import {
  ForbiddenException,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import { ERROR_CODE, type MoveTaskRequest, type TaskResponse } from '@atrium/shared'
import { ProjectsService } from '@modules/tracker/projects'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { emitBusEvent } from '@common/events'
import { PrismaService } from '@common/prisma'
import { TASK_BUS_EVENT } from '@shared/constants'
import { toDistinctIds } from '@shared/utils'
import { TasksReadService } from './tasks-read.service'
import { TasksRelationsService } from './tasks-relations.service'
import { TasksRepository } from './tasks.repository'
import { canMoveTask } from './tasks-access.utils'
import { toClosedAt } from './tasks-closed.utils'
import { planTaskMove } from './tasks-move.utils'
import { INVALID_NEIGHBOUR_MESSAGE, TASK_FORBIDDEN_MESSAGE } from './tasks.constants'
import type { TaskMovedPayload } from './tasks.types'
import { TaskHistoryService } from './history'

@Injectable()
export class TasksMoveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tasksRepository: TasksRepository,
    private readonly projectAccessService: ProjectAccessService,
    private readonly projectsService: ProjectsService,
    private readonly tasksReadService: TasksReadService,
    private readonly tasksRelationsService: TasksRelationsService,
    private readonly taskHistoryService: TaskHistoryService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async move(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    request: MoveTaskRequest,
  ): Promise<TaskResponse> {
    const { statusId, beforeId, afterId } = request

    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const task = await this.tasksReadService.findAccessRow(projectId, number)

    if (!canMoveTask(context.role, userId, task)) {
      throw new ForbiddenException(TASK_FORBIDDEN_MESSAGE)
    }

    const { row, prior } = await this.prisma.runTransaction(async () => {
      await this.projectsService.takeLock(projectId)

      const prior = await this.tasksReadService.findPrior(projectId, task.id)

      const category = await this.tasksRelationsService.findStatusCategory(
        projectId,
        statusId,
      )

      const column = await this.tasksRepository.selectColumn(projectId, statusId)

      const plan = planTaskMove(column, task.id, beforeId, afterId)

      if (!plan) {
        throw new UnprocessableEntityException({
          message: INVALID_NEIGHBOUR_MESSAGE,
          code: ERROR_CODE.INVALID_NEIGHBOUR,
        })
      }

      await this.tasksRepository.updateRanks(projectId, plan.renumbered)

      const updated = await this.tasksRepository.update(task.id, projectId, {
        statusId,
        rank: plan.rank,
        closedAt: toClosedAt(category, prior.closedAt, new Date()),
      })

      await this.taskHistoryService.recordChanges(userId, prior, updated, category)

      return { row: updated, prior }
    })

    const movedTask = await this.tasksReadService.presentTask(key, row)

    const isStatusChanged = statusId !== prior.statusId

    const event: TaskMovedPayload = {
      projectId,
      key,
      task: movedTask,
      beforeId: beforeId ?? null,
      afterId: afterId ?? null,
      parentIds: isStatusChanged ? toDistinctIds([row.parentId]) : [],
      actorId: userId,
      priorStatusId: prior.statusId,
      priorAssigneeId: prior.assigneeId,
    }

    await emitBusEvent(this.eventEmitter, TASK_BUS_EVENT.MOVED, event)

    const markedTask = await this.tasksReadService.markForCaller(userId, movedTask)

    return { task: markedTask }
  }
}
