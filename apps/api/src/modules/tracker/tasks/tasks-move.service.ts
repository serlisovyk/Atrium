import {
  ForbiddenException,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common'
import {
  ERROR_CODE,
  SOCKET_EVENT,
  type MoveTaskRequest,
  type TaskResponse,
} from '@atrium/shared'
import { RealtimeService } from '@modules/realtime'
import { ProjectsService } from '@modules/tracker/projects'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { toClosedAt } from '@shared/utils'
import { TasksEventsService } from './tasks-events.service'
import { TasksReadService } from './tasks-read.service'
import { TasksRelationsService } from './tasks-relations.service'
import { canMoveTask, planTaskMove } from './tasks.utils'
import {
  INVALID_NEIGHBOUR_MESSAGE,
  RANKED_TASK_SELECT,
  TASK_FORBIDDEN_MESSAGE,
  TASK_ORDER,
  TASK_SELECT,
} from './tasks.constants'
import { TaskHistoryService } from './history'

@Injectable()
export class TasksMoveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly projectsService: ProjectsService,
    private readonly tasksReadService: TasksReadService,
    private readonly tasksRelationsService: TasksRelationsService,
    private readonly tasksEventsService: TasksEventsService,
    private readonly taskHistoryService: TaskHistoryService,
    private readonly realtimeService: RealtimeService,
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

    const { row, prior } = await this.prisma.$transaction(async (transaction) => {
      await this.projectsService.lock(projectId, transaction)

      const prior = await this.tasksReadService.findPrior(
        projectId,
        task.id,
        transaction,
      )

      const category = await this.tasksRelationsService.findStatusCategory(
        projectId,
        statusId,
        transaction,
      )

      const column = await transaction.task.findMany({
        where: { projectId, statusId },
        select: RANKED_TASK_SELECT,
        orderBy: [...TASK_ORDER],
      })

      const plan = planTaskMove(column, task.id, beforeId, afterId)

      if (!plan) {
        throw new UnprocessableEntityException({
          message: INVALID_NEIGHBOUR_MESSAGE,
          code: ERROR_CODE.INVALID_NEIGHBOUR,
        })
      }

      await Promise.all(
        plan.renumbered.map(({ id, rank }) =>
          transaction.task.update({ where: { id, projectId }, data: { rank } }),
        ),
      )

      const updated = await transaction.task.update({
        where: { id: task.id, projectId },
        data: {
          statusId,
          rank: plan.rank,
          closedAt: toClosedAt(category, prior.closedAt, new Date()),
        },
        select: TASK_SELECT,
      })

      await this.taskHistoryService.recordChanges(
        userId,
        prior,
        updated,
        category,
        transaction,
      )

      return { row: updated, prior }
    })

    const movedTask = await this.tasksReadService.presentTask(key, row)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_MOVED, {
      projectId,
      task: movedTask,
      beforeId: beforeId ?? null,
      afterId: afterId ?? null,
    })

    if (statusId !== prior.statusId) {
      await this.tasksEventsService.publishParents(key, projectId, [row.parentId])
    }

    return { task: movedTask }
  }
}
