import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'
import {
  ERROR_CODE,
  FIELD_ERROR_CODE,
  OPEN_STATUS_CATEGORIES,
  rankBetween,
  SOCKET_EVENT,
  STATUS_CATEGORY,
  TASK_EVENT_TYPE,
  WORKSPACE_ROLE,
  type BoardResponse,
  type CreateTaskRequest,
  type MoveTaskRequest,
  type StatusCategory,
  type Task,
  type TaskResponse,
  type TasksQuery,
  type TasksResponse,
  type UpdateTaskRequest,
} from '@atrium/shared'
import { RealtimeService } from '@modules/realtime'
import { ProjectsService } from '@modules/tracker/projects'
import type { WorkspaceContext } from '@modules/workspaces/workspaces'
import { PrismaService, type Prisma } from '@common/prisma'
import { MS_PER_DAY, STATUS_ORDER, STATUS_SELECT } from '@shared/constants'
import { toClosedAt } from '@shared/utils'
import {
  BOARD_CLOSED_DAYS,
  INVALID_ASSIGNEE_MESSAGE,
  INVALID_NEIGHBOUR_MESSAGE,
  INVALID_PARENT_MESSAGE,
  LABELS_INVALID_MESSAGE,
  NEW_TASK_CATEGORIES,
  NO_OPEN_STATUS_MESSAGE,
  NO_SUBTASKS,
  RANKED_TASK_SELECT,
  STATUS_INVALID_MESSAGE,
  TASK_ACCESS_SELECT,
  TASK_FORBIDDEN_MESSAGE,
  TASK_HISTORY_SELECT,
  TASK_NOT_FOUND_MESSAGE,
  TASK_ORDER,
  TASK_SELECT,
} from './tasks.constants'
import type {
  NewTaskStatus,
  SubtaskProgress,
  TaskAccessRow,
  TaskRow,
} from './tasks.types'
import { toTaskListOrder, toTaskListWhere } from './tasks-list.utils'
import {
  canDeleteTask,
  canMoveTask,
  canUpdateTask,
  planTaskMove,
  toDueDate,
  toTask,
  toTaskChanges,
  toTaskSnapshot,
} from './tasks.utils'
import { TaskHistoryService } from './history'

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsService: ProjectsService,
    private readonly taskHistoryService: TaskHistoryService,
    private readonly realtimeService: RealtimeService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
    query: TasksQuery,
  ): Promise<TasksResponse> {
    const { id: projectId } = await this.projectsService.findVisible(
      context,
      userId,
      key,
    )

    const { sort, direction, page, pageSize } = query

    const where = toTaskListWhere({ projectId, key, userId }, query)

    const [rows, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        select: TASK_SELECT,
        orderBy: toTaskListOrder(sort, direction),
        ...(page === undefined
          ? {}
          : { skip: (page - 1) * pageSize, take: pageSize }),
      }),
      this.prisma.task.count({ where }),
    ])

    return { tasks: await this.presentTasks(key, rows), total }
  }

  async board(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<BoardResponse> {
    const { id: projectId } = await this.projectsService.findVisible(
      context,
      userId,
      key,
    )

    const closedSince = new Date(Date.now() - BOARD_CLOSED_DAYS * MS_PER_DAY)

    const [statuses, rows] = await Promise.all([
      this.prisma.status.findMany({
        where: { projectId },
        select: STATUS_SELECT,
        orderBy: [...STATUS_ORDER],
      }),
      this.prisma.task.findMany({
        where: {
          projectId,
          OR: [{ closedAt: null }, { closedAt: { gte: closedSince } }],
        },
        select: TASK_SELECT,
        orderBy: [...TASK_ORDER],
      }),
    ])

    return { statuses, tasks: await this.presentTasks(key, rows) }
  }

  async open(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
  ): Promise<TaskResponse> {
    const { id: projectId } = await this.projectsService.findVisible(
      context,
      userId,
      key,
    )

    const row = await this.prisma.task.findFirst({
      where: { projectId, number },
      select: TASK_SELECT,
    })

    if (!row) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    return { task: await this.presentTask(key, row) }
  }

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
    const { id: projectId } = await this.projectsService.findForWrite(
      context,
      userId,
      key,
    )

    if (assigneeId) await this.assertAssignee(context, projectId, assigneeId)

    if (parentId) await this.assertParent(this.prisma, projectId, parentId)

    const row = await this.prisma.$transaction(async (transaction) => {
      const { statusId, category } = requestedStatusId
        ? {
            statusId: requestedStatusId,
            category: await this.findStatusCategory(
              transaction,
              projectId,
              requestedStatusId,
            ),
          }
        : await this.findNewTaskStatus(transaction, projectId)

      const { taskCounter } = await transaction.project.update({
        where: { id: projectId },
        data: { taskCounter: { increment: 1 } },
        select: { taskCounter: true },
      })

      const lastTask = await transaction.task.findFirst({
        where: { projectId },
        select: { rank: true },
        orderBy: [{ rank: 'desc' }, { id: 'desc' }],
      })

      const created = await transaction.task.create({
        data: {
          ...fields,
          projectId,
          number: taskCounter,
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

    const task = await this.presentTask(key, row)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_CREATED, {
      projectId,
      task,
    })

    if (row.parentId) await this.publishParent(key, projectId, row.parentId)

    return { task }
  }

  async update(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    body: UpdateTaskRequest,
  ): Promise<TaskResponse> {
    const { id: projectId } = await this.projectsService.findForWrite(
      context,
      userId,
      key,
    )

    const task = await this.findAccessRow(projectId, number)

    if (!canUpdateTask(context.role, userId, task, body)) {
      throw new ForbiddenException(TASK_FORBIDDEN_MESSAGE)
    }

    const { statusId, assigneeId, parentId, dueDate, labelIds, ...fields } = body

    if (assigneeId) await this.assertAssignee(context, projectId, assigneeId)

    const { row, prior } = await this.prisma.$transaction(async (transaction) => {
      if (parentId) {
        await this.assertParent(transaction, projectId, parentId, task.id)
      }

      const prior = await transaction.task.findFirst({
        where: { id: task.id, projectId },
        select: TASK_HISTORY_SELECT,
      })

      if (!prior) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

      const category = statusId
        ? await this.findStatusCategory(transaction, projectId, statusId)
        : prior.status.category

      if (labelIds) {
        await this.replaceLabels(transaction, projectId, task.id, labelIds)
      }

      const updated = await transaction.task.update({
        where: { id: task.id, projectId },
        data: {
          ...fields,
          statusId,
          assigneeId,
          parentId,
          closedAt: statusId
            ? toClosedAt(category, task.closedAt, new Date())
            : undefined,
          dueDate: toDueDate(dueDate),
        },
        select: TASK_SELECT,
      })

      const changes = toTaskChanges(
        toTaskSnapshot(prior, prior.status.category),
        toTaskSnapshot(updated, category),
      )

      await this.taskHistoryService.record(
        changes.map((change) => ({ ...change, taskId: task.id, actorId: userId })),
        transaction,
      )

      return { row: updated, prior }
    })

    const changedTask = await this.presentTask(key, row)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_UPDATED, {
      projectId,
      task: changedTask,
    })

    if (parentId !== undefined || statusId !== undefined) {
      const parentIds = new Set([prior.parentId, row.parentId])

      for (const id of parentIds) {
        if (id) await this.publishParent(key, projectId, id)
      }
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
    const { id: projectId } = await this.projectsService.findForWrite(
      context,
      userId,
      key,
    )

    const task = await this.findAccessRow(projectId, number)

    if (!canMoveTask(context.role, userId, task)) {
      throw new ForbiddenException(TASK_FORBIDDEN_MESSAGE)
    }

    const { row, prior } = await this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT "id" FROM "projects" WHERE "id" = ${projectId}::uuid FOR UPDATE`

      const prior = await transaction.task.findFirst({
        where: { id: task.id, projectId },
        select: TASK_HISTORY_SELECT,
      })

      if (!prior) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

      const category = await this.findStatusCategory(
        transaction,
        projectId,
        statusId,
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

      const changes = toTaskChanges(
        toTaskSnapshot(prior, prior.status.category),
        toTaskSnapshot(updated, category),
      )

      await this.taskHistoryService.record(
        changes.map((change) => ({ ...change, taskId: task.id, actorId: userId })),
        transaction,
      )

      return { row: updated, prior }
    })

    const movedTask = await this.presentTask(key, row)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_MOVED, {
      projectId,
      task: movedTask,
      beforeId: beforeId ?? null,
      afterId: afterId ?? null,
    })

    if (row.parentId && statusId !== prior.statusId) {
      await this.publishParent(key, projectId, row.parentId)
    }

    return { task: movedTask }
  }

  async remove(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
  ): Promise<void> {
    const { id: projectId } = await this.projectsService.findForWrite(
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

    if (task.parentId) await this.publishParent(key, projectId, task.parentId)
  }

  private async publishParent(
    key: string,
    projectId: string,
    parentId: string,
  ): Promise<void> {
    const row = await this.prisma.task.findFirst({
      where: { id: parentId, projectId },
      select: TASK_SELECT,
    })

    if (!row) return

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_UPDATED, {
      projectId,
      task: await this.presentTask(key, row),
    })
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

  private async findStatusCategory(
    transaction: Pick<Prisma.TransactionClient, 'status'>,
    projectId: string,
    statusId: string,
  ): Promise<StatusCategory> {
    const status = await transaction.status.findFirst({
      where: { id: statusId, projectId },
      select: { category: true },
    })

    if (!status) {
      throw new BadRequestException({
        message: STATUS_INVALID_MESSAGE,
        details: { statusId: FIELD_ERROR_CODE.INVALID },
      })
    }

    return status.category
  }

  private async replaceLabels(
    transaction: Pick<Prisma.TransactionClient, 'label' | 'taskLabel'>,
    projectId: string,
    taskId: string,
    labelIds: readonly string[],
  ): Promise<void> {
    const uniqueIds = [...new Set(labelIds)]

    const knownCount = await transaction.label.count({
      where: { id: { in: uniqueIds }, projectId },
    })

    if (knownCount !== uniqueIds.length) {
      throw new BadRequestException({
        message: LABELS_INVALID_MESSAGE,
        details: { labelIds: FIELD_ERROR_CODE.INVALID },
      })
    }

    await transaction.taskLabel.deleteMany({ where: { taskId } })

    await transaction.taskLabel.createMany({
      data: uniqueIds.map((labelId) => ({ taskId, labelId })),
    })
  }

  private async findNewTaskStatus(
    transaction: Pick<Prisma.TransactionClient, 'status'>,
    projectId: string,
  ): Promise<NewTaskStatus> {
    const newTaskStatus = await transaction.status.findFirst({
      where: { projectId, category: { in: [...NEW_TASK_CATEGORIES] } },
      select: { id: true, category: true },
      orderBy: [...STATUS_ORDER],
    })

    if (newTaskStatus) {
      return { statusId: newTaskStatus.id, category: newTaskStatus.category }
    }

    const openStatus = await transaction.status.findFirst({
      where: { projectId, category: { in: [...OPEN_STATUS_CATEGORIES] } },
      select: { id: true, category: true },
      orderBy: [...STATUS_ORDER],
    })

    if (openStatus) return { statusId: openStatus.id, category: openStatus.category }

    throw new ConflictException({
      message: NO_OPEN_STATUS_MESSAGE,
      code: ERROR_CODE.STATUS_REQUIRED,
    })
  }

  private async assertAssignee(
    context: WorkspaceContext,
    projectId: string,
    assigneeId: string,
  ): Promise<void> {
    const canSeeProject = await this.canSeeProject(context, projectId, assigneeId)

    if (canSeeProject) return

    throw new UnprocessableEntityException({
      message: INVALID_ASSIGNEE_MESSAGE,
      code: ERROR_CODE.INVALID_ASSIGNEE,
    })
  }

  private async canSeeProject(
    { workspace }: WorkspaceContext,
    projectId: string,
    userId: string,
  ): Promise<boolean> {
    const membership = await this.prisma.membership.findUnique({
      where: { userId_workspaceId: { userId, workspaceId: workspace.id } },
      select: { id: true, role: true },
    })

    if (!membership) return false

    if (membership.role !== WORKSPACE_ROLE.GUEST) return true

    const addedGuest = await this.prisma.projectGuest.findFirst({
      where: { projectId, membershipId: membership.id },
      select: { id: true },
    })

    return addedGuest !== null
  }

  private async assertParent(
    client: Pick<Prisma.TransactionClient, 'task'>,
    projectId: string,
    parentId: string,
    taskId?: string,
  ): Promise<void> {
    const parentTask = await client.task.findFirst({
      where: { id: parentId, projectId },
      select: { parentId: true },
    })

    const subtaskCount =
      taskId === undefined
        ? 0
        : await client.task.count({ where: { parentId: taskId } })

    const isTopLevel = parentTask?.parentId === null
    const isOwnParent = parentId === taskId

    if (isTopLevel && !isOwnParent && subtaskCount === 0) return

    throw new UnprocessableEntityException({
      message: INVALID_PARENT_MESSAGE,
      code: ERROR_CODE.INVALID_PARENT,
    })
  }

  private async presentTask(key: string, row: TaskRow): Promise<Task> {
    const progress = await this.findProgress([row.id])

    return toTask(row, key, progress.get(row.id) ?? NO_SUBTASKS)
  }

  private async presentTasks(
    key: string,
    rows: readonly TaskRow[],
  ): Promise<Task[]> {
    const progress = await this.findProgress(rows.map(({ id }) => id))

    return rows.map((row) => toTask(row, key, progress.get(row.id) ?? NO_SUBTASKS))
  }

  private async findProgress(
    parentIds: readonly string[],
  ): Promise<ReadonlyMap<string, SubtaskProgress>> {
    const progress = new Map<string, SubtaskProgress>()

    if (parentIds.length === 0) return progress

    const where = { parentId: { in: [...parentIds] } }

    const [totals, doneCounts] = await Promise.all([
      this.prisma.task.groupBy({ by: ['parentId'], where, _count: { _all: true } }),
      this.prisma.task.groupBy({
        by: ['parentId'],
        where: { ...where, status: { category: STATUS_CATEGORY.DONE } },
        _count: { _all: true },
      }),
    ])

    const doneByParent = new Map(
      doneCounts.map(({ parentId, _count }) => [parentId, _count._all]),
    )

    for (const { parentId, _count } of totals) {
      if (parentId === null) continue

      progress.set(parentId, {
        done: doneByParent.get(parentId) ?? 0,
        total: _count._all,
      })
    }

    return progress
  }
}
