import { ForbiddenException, Injectable } from '@nestjs/common'
import {
  rankBetween,
  SOCKET_EVENT,
  TASK_EVENT_TYPE,
  type CreateTaskRequest,
  type StatusCategory,
  type TaskResponse,
  type UpdateTaskRequest,
} from '@atrium/shared'
import { RealtimeService } from '@modules/realtime'
import { ProjectsService } from '@modules/tracker/projects'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService, type Prisma } from '@common/prisma'
import { toClosedAt } from '@shared/utils'
import { TasksEventsService } from './tasks-events.service'
import { TasksReadService } from './tasks-read.service'
import { TasksRelationsService } from './tasks-relations.service'
import {
  canDeleteTask,
  canUpdateTask,
  toDueDate,
  toParentId,
  toPoints,
  toUpdateClosedAt,
} from './tasks.utils'
import { TASK_FORBIDDEN_MESSAGE, TASK_SELECT } from './tasks.constants'
import type { TaskHistoryRow } from './tasks.types'
import { TaskHistoryService } from './history'

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly tasksRelationsService: TasksRelationsService,
    private readonly projectsService: ProjectsService,
    private readonly taskHistoryService: TaskHistoryService,
    private readonly realtimeService: RealtimeService,
    private readonly tasksReadService: TasksReadService,
    private readonly tasksEventsService: TasksEventsService,
  ) {}

  async create(
    context: WorkspaceContext,
    userId: string,
    key: string,
    request: CreateTaskRequest,
  ): Promise<TaskResponse> {
    const {
      statusId: requestedStatusId,
      parentId,
      assigneeId,
      dueDate,
      points,
      ...fields
    } = request

    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    if (assigneeId) {
      await this.tasksRelationsService.assertAssignee(projectId, assigneeId)
    }

    this.tasksRelationsService.assertPointsFit(points, parentId)

    if (parentId) {
      await this.tasksRelationsService.assertParent(this.prisma, projectId, parentId)
    }

    const row = await this.prisma.$transaction(async (transaction) => {
      const { statusId, category } =
        await this.tasksRelationsService.findInitialStatus(
          projectId,
          requestedStatusId,
          transaction,
        )

      const taskNumber = await this.projectsService.nextTaskNumber(
        projectId,
        transaction,
      )

      const lastTask = await transaction.task.findFirst({
        where: { projectId },
        select: { rank: true },
        orderBy: [{ rank: 'desc' }, { id: 'desc' }],
      })

      const created = await transaction.task.create({
        data: {
          ...fields,
          points,
          projectId,
          number: taskNumber,
          creatorId: userId,
          statusId,
          assigneeId,
          parentId,
          closedAt: toClosedAt(category, null, new Date()),
          dueDate: toDueDate(dueDate),
          rank: rankBetween(lastTask?.rank ?? null, null),
        },
        select: TASK_SELECT,
      })

      await this.taskHistoryService.record(
        [
          {
            taskId: created.id,
            actorId: userId,
            type: TASK_EVENT_TYPE.CREATED,
            before: null,
            after: null,
          },
        ],
        transaction,
      )

      return created
    })

    const task = await this.tasksReadService.presentTask(key, row)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_CREATED, {
      projectId,
      task,
    })

    await this.tasksEventsService.publishParents(key, projectId, [row.parentId])

    return { task }
  }

  async update(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    body: UpdateTaskRequest,
  ): Promise<TaskResponse> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const task = await this.tasksReadService.findAccessRow(projectId, number)

    if (!canUpdateTask(context.role, userId, task, body)) {
      throw new ForbiddenException(TASK_FORBIDDEN_MESSAGE)
    }

    const { statusId, assigneeId, parentId, dueDate, labelIds, points, ...fields } =
      body

    this.tasksRelationsService.assertPointsFit(
      points,
      toParentId(parentId, task.parentId),
    )

    if (assigneeId) {
      await this.tasksRelationsService.assertAssignee(projectId, assigneeId)
    }

    const { row, prior } = await this.prisma.$transaction(async (transaction) => {
      if (parentId) {
        await this.tasksRelationsService.assertParent(
          transaction,
          projectId,
          parentId,
          task.id,
        )
      }

      const prior = await this.tasksReadService.findPrior(
        projectId,
        task.id,
        transaction,
      )

      const category = await this.findCategory(
        projectId,
        statusId,
        prior,
        transaction,
      )

      if (labelIds) {
        await this.tasksRelationsService.replaceLabels(
          projectId,
          task.id,
          labelIds,
          transaction,
        )
      }

      const updated = await transaction.task.update({
        where: { id: task.id, projectId },
        data: {
          ...fields,
          statusId,
          assigneeId,
          parentId,
          points: toPoints(points, parentId),
          closedAt: toUpdateClosedAt(statusId, category, prior, new Date()),
          dueDate: toDueDate(dueDate),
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

    const changedTask = await this.tasksReadService.presentTask(key, row)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_UPDATED, {
      projectId,
      task: changedTask,
    })

    if (parentId !== undefined || statusId !== undefined) {
      await this.tasksEventsService.publishParents(key, projectId, [
        prior.parentId,
        row.parentId,
      ])
    }

    return { task: changedTask }
  }

  async remove(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
  ): Promise<void> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const task = await this.tasksReadService.findAccessRow(projectId, number)

    if (!canDeleteTask(context.role, userId, task)) {
      throw new ForbiddenException(TASK_FORBIDDEN_MESSAGE)
    }

    const subtasks = await this.prisma.task.findMany({
      where: { parentId: task.id, projectId },
      select: { id: true },
    })

    const { count } = await this.prisma.task.deleteMany({
      where: { id: task.id, projectId },
    })

    if (count === 0) return

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_DELETED, {
      projectId,
      taskId: task.id,
      subtaskIds: subtasks.map(({ id }) => id),
    })

    await this.tasksEventsService.publishParents(key, projectId, [task.parentId])
  }

  private async findCategory(
    projectId: string,
    statusId: string | undefined,
    prior: TaskHistoryRow,
    transaction: Prisma.TransactionClient,
  ): Promise<StatusCategory> {
    if (!statusId) return prior.status.category

    return this.tasksRelationsService.findStatusCategory(
      projectId,
      statusId,
      transaction,
    )
  }
}
