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
import { TaskTimersService } from '@modules/tracker/task-timers'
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
import { TaskCascadeService } from './cascade'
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
    private readonly taskCascadeService: TaskCascadeService,
    private readonly taskTimersService: TaskTimersService,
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
      sprintId,
      labelIds,
      ...fields
    } = request

    const project = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const projectId = project.id

    if (assigneeId) {
      await this.tasksRelationsService.assertAssignee(projectId, assigneeId)
    }

    this.tasksRelationsService.assertPointsFit(points, parentId)

    await this.tasksRelationsService.assertSprint(project, sprintId, parentId)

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

      const taskSprintId = await this.tasksRelationsService.resolveSprintId(
        transaction,
        sprintId,
        parentId,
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
          sprintId: taskSprintId,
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

      const labels = await this.tasksRelationsService.addLabels(
        projectId,
        created.id,
        labelIds ?? [],
        transaction,
      )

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

      return { ...created, labels }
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
    const project = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const projectId = project.id

    const task = await this.tasksReadService.findAccessRow(projectId, number)

    if (!canUpdateTask(context.role, userId, task, body)) {
      throw new ForbiddenException(TASK_FORBIDDEN_MESSAGE)
    }

    const {
      statusId,
      assigneeId,
      parentId,
      dueDate,
      labelIds,
      points,
      sprintId,
      ...fields
    } = body

    const nextParentId = toParentId(parentId, task.parentId)

    this.tasksRelationsService.assertPointsFit(points, nextParentId)

    await this.tasksRelationsService.assertSprint(project, sprintId, nextParentId)

    if (assigneeId) {
      await this.tasksRelationsService.assertAssignee(projectId, assigneeId)
    }

    const { row, prior, movedSubtasks } = await this.prisma.$transaction(
      async (transaction) => {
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

        const nextSprintId = await this.tasksRelationsService.resolveSprintId(
          transaction,
          sprintId,
          parentId,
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
            sprintId: nextSprintId,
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

        const movedSubtasks = await this.moveSubtasks(
          task.id,
          sprintId,
          userId,
          transaction,
        )

        return { row: updated, prior, movedSubtasks }
      },
    )

    const changedTask = await this.tasksReadService.presentTask(key, row)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_UPDATED, {
      projectId,
      task: changedTask,
    })

    if (movedSubtasks > 0) this.realtimeService.publishResync(projectId)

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

    const timers = await this.taskTimersService.findOnTasks([
      task.id,
      ...subtasks.map(({ id }) => id),
    ])

    const { count } = await this.prisma.task.deleteMany({
      where: { id: task.id, projectId },
    })

    if (count === 0) return

    this.taskTimersService.publishDiscarded(timers)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_DELETED, {
      projectId,
      taskId: task.id,
      subtaskIds: subtasks.map(({ id }) => id),
    })

    await this.tasksEventsService.publishParents(key, projectId, [task.parentId])
  }

  private async moveSubtasks(
    taskId: string,
    sprintId: string | null | undefined,
    userId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<number> {
    if (sprintId === undefined) return 0

    return this.taskCascadeService.setSubtasksSprint(
      taskId,
      sprintId,
      userId,
      transaction,
    )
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
