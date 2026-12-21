import { ForbiddenException, Injectable } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  rankBetween,
  TASK_EVENT_TYPE,
  type CreateTaskRequest,
  type StatusCategory,
  type TaskResponse,
  type UpdateTaskRequest,
} from '@atrium/shared'
import { ProjectsService } from '@modules/tracker/projects'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { emitBusEvent } from '@common/events'
import { PrismaService } from '@common/prisma'
import { TASK_BUS_EVENT } from '@shared/constants'
import { pickSent, toDistinctIds } from '@shared/utils'
import { TasksEditConflictService } from './tasks-edit-conflict.service'
import { TasksReadService } from './tasks-read.service'
import { TasksRelationsService } from './tasks-relations.service'
import { TasksRepository } from './tasks.repository'
import { canUpdateTask } from './tasks-access.utils'
import { toClosedAt } from './tasks-closed.utils'
import { toDueDate, toPoints, toUpdateClosedAt } from './tasks-write.utils'
import { TASK_FORBIDDEN_MESSAGE } from './tasks.constants'
import type {
  TaskCreatedPayload,
  TaskHistoryRow,
  TaskRow,
  TaskUpdatedPayload,
} from './tasks.types'
import { TaskCascadeService } from './cascade'
import { TaskHistoryService } from './history'

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tasksRepository: TasksRepository,
    private readonly projectAccessService: ProjectAccessService,
    private readonly tasksRelationsService: TasksRelationsService,
    private readonly projectsService: ProjectsService,
    private readonly taskHistoryService: TaskHistoryService,
    private readonly eventEmitter: EventEmitter2,
    private readonly tasksReadService: TasksReadService,
    private readonly taskCascadeService: TaskCascadeService,
    private readonly tasksEditConflictService: TasksEditConflictService,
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
      await this.tasksRelationsService.assertParent(projectId, parentId)
    }

    const row = await this.prisma.runTransaction(async () => {
      const { statusId, category } =
        await this.tasksRelationsService.findInitialStatus(
          projectId,
          requestedStatusId,
        )

      const taskSprintId = await this.tasksRelationsService.resolveSprintId(
        sprintId,
        parentId,
      )

      const taskNumber = await this.projectsService.nextTaskNumber(projectId)

      const lastRank = await this.tasksRepository.selectLastRank(projectId)

      const created = await this.tasksRepository.insert({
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
        rank: rankBetween(lastRank, null),
      })

      const labels = await this.tasksRelationsService.addLabels(
        projectId,
        created.id,
        labelIds ?? [],
      )

      await this.taskHistoryService.record([
        {
          taskId: created.id,
          actorId: userId,
          type: TASK_EVENT_TYPE.CREATED,
          before: null,
          after: null,
        },
      ])

      return { ...created, labels }
    })

    const task = await this.tasksReadService.presentTask(key, row)

    const event: TaskCreatedPayload = {
      projectId,
      key,
      task,
      parentIds: toDistinctIds([row.parentId]),
    }

    await emitBusEvent(this.eventEmitter, TASK_BUS_EVENT.CREATED, event)

    const markedTask = await this.tasksReadService.markNew(userId, task)

    return { task: markedTask }
  }

  async change(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    request: UpdateTaskRequest,
  ): Promise<TaskResponse> {
    const { expectedUpdatedAt, ...body } = request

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

    const nextParentId = pickSent(parentId, task.parentId)

    this.tasksRelationsService.assertPointsFit(points, nextParentId)

    await this.tasksRelationsService.assertSprint(project, sprintId, nextParentId)

    if (assigneeId) {
      await this.tasksRelationsService.assertAssignee(projectId, assigneeId)
    }

    const { row, prior, movedSubtasks } = await this.prisma.runTransaction(
      async () => {
        if (expectedUpdatedAt) {
          await this.tasksEditConflictService.claim(
            key,
            userId,
            projectId,
            task.id,
            expectedUpdatedAt,
          )
        }

        if (parentId) {
          await this.tasksRelationsService.assertParent(projectId, parentId, task.id)
        }

        const prior = await this.tasksReadService.findPrior(projectId, task.id)

        const nextSprintId = await this.tasksRelationsService.resolveSprintId(
          sprintId,
          parentId,
        )

        const category = await this.findCategory(projectId, statusId, prior)

        if (labelIds) {
          await this.tasksRelationsService.replaceLabels(
            projectId,
            task.id,
            labelIds,
          )
        }

        const updated = await this.tasksRepository.update(task.id, projectId, {
          ...fields,
          statusId,
          assigneeId,
          parentId,
          points: toPoints(points, parentId),
          sprintId: nextSprintId,
          closedAt: toUpdateClosedAt(statusId, category, prior, new Date()),
          dueDate: toDueDate(dueDate),
        })

        await this.taskHistoryService.recordChanges(userId, prior, updated, category)

        const movedSubtasks = await this.moveSubtasks(task.id, sprintId, userId)

        return { row: updated, prior, movedSubtasks }
      },
    )

    const changedTask = await this.tasksReadService.presentTask(key, row)

    const event: TaskUpdatedPayload = {
      projectId,
      key,
      task: changedTask,
      parentIds: this.findAffectedParentIds(prior, row, body),
      movedSubtasks,
      actorId: userId,
      priorStatusId: prior.statusId,
      priorAssigneeId: prior.assigneeId,
    }

    await emitBusEvent(this.eventEmitter, TASK_BUS_EVENT.UPDATED, event)

    const markedTask = await this.tasksReadService.markForCaller(userId, changedTask)

    return { task: markedTask }
  }

  private findAffectedParentIds(
    prior: TaskHistoryRow,
    row: TaskRow,
    body: UpdateTaskRequest,
  ): string[] {
    const { parentId, statusId } = body

    if (parentId === undefined && statusId === undefined) return []

    return toDistinctIds([prior.parentId, row.parentId])
  }

  private async moveSubtasks(
    taskId: string,
    sprintId: string | null | undefined,
    userId: string,
  ): Promise<number> {
    if (sprintId === undefined) return 0

    return this.taskCascadeService.setSubtasksSprint(taskId, sprintId, userId)
  }

  private async findCategory(
    projectId: string,
    statusId: string | undefined,
    prior: TaskHistoryRow,
  ): Promise<StatusCategory> {
    if (!statusId) return prior.status.category

    return this.tasksRelationsService.findStatusCategory(projectId, statusId)
  }
}
