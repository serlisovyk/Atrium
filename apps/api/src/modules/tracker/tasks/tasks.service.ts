import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'
import {
  ERROR_CODE,
  rankBetween,
  SOCKET_EVENT,
  TASK_EVENT_TYPE,
  type CreateTaskRequest,
  type MoveTaskRequest,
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
import { TasksReadService } from './tasks-read.service'
import { TasksRelationsService } from './tasks-relations.service'
import {
  canDeleteTask,
  canMoveTask,
  canUpdateTask,
  planTaskMove,
  toDueDate,
  toTaskChanges,
  toTaskSnapshot,
  toUpdateClosedAt,
} from './tasks.utils'
import {
  INVALID_NEIGHBOUR_MESSAGE,
  RANKED_TASK_SELECT,
  TASK_ACCESS_SELECT,
  TASK_FORBIDDEN_MESSAGE,
  TASK_HISTORY_SELECT,
  TASK_NOT_FOUND_MESSAGE,
  TASK_ORDER,
  TASK_SELECT,
} from './tasks.constants'
import type { TaskAccessRow, TaskHistoryRow, TaskRow } from './tasks.types'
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
  ) {}

  async create(
    context: WorkspaceContext,
    userId: string,
    key: string,
    {
      statusId: requestedStatusId,
      parentId,
      assigneeId,
      dueDate,
      ...fields
    }: CreateTaskRequest,
  ): Promise<TaskResponse> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    if (assigneeId) {
      await this.tasksRelationsService.assertAssignee(projectId, assigneeId)
    }

    if (parentId) {
      await this.tasksRelationsService.assertParent(this.prisma, projectId, parentId)
    }

    const row = await this.prisma.$transaction(async (transaction) => {
      const { statusId, category } = requestedStatusId
        ? {
            statusId: requestedStatusId,
            category: await this.tasksRelationsService.findStatusCategory(
              projectId,
              requestedStatusId,
              transaction,
            ),
          }
        : await this.tasksRelationsService.findNewTaskStatus(projectId, transaction)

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

    await this.publishParents(key, projectId, [row.parentId])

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

    const task = await this.findAccessRow(projectId, number)

    if (!canUpdateTask(context.role, userId, task, body)) {
      throw new ForbiddenException(TASK_FORBIDDEN_MESSAGE)
    }

    const { statusId, assigneeId, parentId, dueDate, labelIds, ...fields } = body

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

      const prior = await this.findPrior(transaction, projectId, task.id)

      const category = statusId
        ? await this.tasksRelationsService.findStatusCategory(
            projectId,
            statusId,
            transaction,
          )
        : prior.status.category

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
          closedAt: toUpdateClosedAt(statusId, category, prior, new Date()),
          dueDate: toDueDate(dueDate),
        },
        select: TASK_SELECT,
      })

      await this.recordChanges(transaction, userId, prior, updated, category)

      return { row: updated, prior }
    })

    const changedTask = await this.tasksReadService.presentTask(key, row)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_UPDATED, {
      projectId,
      task: changedTask,
    })

    if (parentId !== undefined || statusId !== undefined) {
      await this.publishParents(key, projectId, [prior.parentId, row.parentId])
    }

    return { task: changedTask }
  }

  async move(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    { statusId, beforeId, afterId }: MoveTaskRequest,
  ): Promise<TaskResponse> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const task = await this.findAccessRow(projectId, number)

    if (!canMoveTask(context.role, userId, task)) {
      throw new ForbiddenException(TASK_FORBIDDEN_MESSAGE)
    }

    const { row, prior } = await this.prisma.$transaction(async (transaction) => {
      await this.projectsService.lock(projectId, transaction)

      const prior = await this.findPrior(transaction, projectId, task.id)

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

      await this.recordChanges(transaction, userId, prior, updated, category)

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
      await this.publishParents(key, projectId, [row.parentId])
    }

    return { task: movedTask }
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

    const task = await this.findAccessRow(projectId, number)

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

    await this.publishParents(key, projectId, [task.parentId])
  }

  private async publishParents(
    key: string,
    projectId: string,
    parentIds: readonly (string | null)[],
  ): Promise<void> {
    for (const parentId of new Set(parentIds)) {
      if (parentId === null) continue

      const row = await this.prisma.task.findFirst({
        where: { id: parentId, projectId },
        select: TASK_SELECT,
      })

      if (!row) continue

      this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_UPDATED, {
        projectId,
        task: await this.tasksReadService.presentTask(key, row),
      })
    }
  }

  private async findPrior(
    transaction: Prisma.TransactionClient,
    projectId: string,
    taskId: string,
  ): Promise<TaskHistoryRow> {
    const prior = await transaction.task.findFirst({
      where: { id: taskId, projectId },
      select: TASK_HISTORY_SELECT,
    })

    if (!prior) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    return prior
  }

  private async recordChanges(
    transaction: Prisma.TransactionClient,
    actorId: string,
    prior: TaskHistoryRow,
    updated: TaskRow,
    category: StatusCategory,
  ): Promise<void> {
    const changes = toTaskChanges(
      toTaskSnapshot(prior, prior.status.category),
      toTaskSnapshot(updated, category),
    )

    await this.taskHistoryService.record(
      changes.map((change) => ({ ...change, taskId: updated.id, actorId })),
      transaction,
    )
  }

  private async findAccessRow(
    projectId: string,
    number: number,
  ): Promise<TaskAccessRow> {
    const task = await this.prisma.task.findFirst({
      where: { projectId, number },
      select: TASK_ACCESS_SELECT,
    })

    if (!task) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    return task
  }
}
