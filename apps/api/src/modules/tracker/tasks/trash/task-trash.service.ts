import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  ERROR_CODE,
  TASK_EVENT_TYPE,
  type PageQuery,
  type TaskResponse,
  type TrashResponse,
} from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TaskTimersService } from '@modules/tracker/task-timers'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { emitBusEvent } from '@common/events'
import { PrismaService } from '@common/prisma'
import { TASK_BUS_EVENT, TASK_NOT_FOUND_MESSAGE } from '@shared/constants'
import { toDistinctIds } from '@shared/utils'
import { TasksReadService } from '../tasks-read.service'
import { TasksRepository } from '../tasks.repository'
import { canDeleteTask } from '../tasks-access.utils'
import { TASK_FORBIDDEN_MESSAGE } from '../tasks.constants'
import type {
  TaskDeletedPayload,
  TaskPurgedPayload,
  TaskRestoredPayload,
} from '../tasks.types'
import { TaskCascadeService } from '../cascade'
import { TaskHistoryService } from '../history'
import { TaskTrashRepository } from './task-trash.repository'
import { toTrashedTasks } from './task-trash.utils'
import {
  PARENT_IN_TRASH_MESSAGE,
  TASK_NOT_IN_TRASH_MESSAGE,
} from './task-trash.constants'

@Injectable()
export class TaskTrashService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tasksRepository: TasksRepository,
    private readonly taskTrashRepository: TaskTrashRepository,
    private readonly projectAccessService: ProjectAccessService,
    private readonly tasksReadService: TasksReadService,
    private readonly taskHistoryService: TaskHistoryService,
    private readonly usersService: UsersService,
    private readonly taskTimersService: TaskTimersService,
    private readonly taskCascadeService: TaskCascadeService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
    { page, pageSize }: PageQuery,
  ): Promise<TrashResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const [rows, total] = await Promise.all([
      this.taskTrashRepository.selectTrashedPage(projectId, page, pageSize),
      this.taskTrashRepository.countTrashed(projectId),
    ])

    const [people, subtaskCounts] = await Promise.all([
      this.usersService.findSummaryMap(rows.map(({ deletedById }) => deletedById)),
      this.taskTrashRepository.selectTrashedSubtaskCounts(rows.map(({ id }) => id)),
    ])

    const tasks = toTrashedTasks(rows, key, people, subtaskCounts)

    return { tasks, total, page, pageSize }
  }

  async trash(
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

    const deletion = { deletedAt: new Date(), deletedById: userId }

    const trashed = await this.prisma.runTransaction(async () => {
      const isDeleted = await this.tasksRepository.updateDeleted(
        task.id,
        projectId,
        deletion,
      )

      if (!isDeleted) return null

      const subtasks = await this.tasksRepository.selectSubtaskIds(
        task.id,
        projectId,
      )

      await this.tasksRepository.updateSubtasksDeleted(task.id, projectId, deletion)

      const subtaskIds = subtasks.map(({ id }) => id)

      const closed = await this.taskTimersService.closeOnTasks([
        task.id,
        ...subtaskIds,
      ])

      await this.taskHistoryService.record([
        {
          taskId: task.id,
          actorId: userId,
          type: TASK_EVENT_TYPE.DELETED,
          before: null,
          after: null,
        },
      ])

      return { subtaskIds, closed }
    })

    if (!trashed) return

    await this.taskTimersService.announceStops(trashed.closed)

    const event: TaskDeletedPayload = {
      projectId,
      key,
      taskId: task.id,
      subtaskIds: trashed.subtaskIds,
      parentIds: toDistinctIds([task.parentId]),
    }

    await emitBusEvent(this.eventEmitter, TASK_BUS_EVENT.DELETED, event)
  }

  async restore(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
  ): Promise<TaskResponse> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const task = await this.taskTrashRepository.selectTrashedAccessByNumber(
      projectId,
      number,
    )

    if (!task?.deletedAt) throw new NotFoundException(TASK_NOT_IN_TRASH_MESSAGE)

    if (!canDeleteTask(context.role, userId, task)) {
      throw new ForbiddenException(TASK_FORBIDDEN_MESSAGE)
    }

    if (task.parent?.deletedAt) {
      throw new ConflictException({
        message: PARENT_IN_TRASH_MESSAGE,
        code: ERROR_CODE.PARENT_IN_TRASH,
      })
    }

    const { deletedAt } = task

    const restored = await this.prisma.runTransaction(async () => {
      const isRestored = await this.taskTrashRepository.updateRestored(
        task.id,
        projectId,
        deletedAt,
      )

      if (!isRestored) throw new NotFoundException(TASK_NOT_IN_TRASH_MESSAGE)

      const subtaskCount = await this.taskTrashRepository.updateSubtasksRestored(
        task.id,
        projectId,
        deletedAt,
      )

      await this.taskHistoryService.record([
        {
          taskId: task.id,
          actorId: userId,
          type: TASK_EVENT_TYPE.RESTORED,
          before: null,
          after: null,
        },
      ])

      if (task.parent) {
        await this.taskCascadeService.moveToSprint(
          [task],
          task.parent.sprintId,
          userId,
        )
      }

      const row = await this.tasksRepository.selectInProject(projectId, task.id)

      return { row, subtaskCount }
    })

    if (!restored.row) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    const restoredTask = await this.tasksReadService.presentTask(key, restored.row)

    const event: TaskRestoredPayload = {
      projectId,
      key,
      task: restoredTask,
      subtaskCount: restored.subtaskCount,
      parentIds: toDistinctIds([restored.row.parentId]),
    }

    await emitBusEvent(this.eventEmitter, TASK_BUS_EVENT.RESTORED, event)

    const markedTask = await this.tasksReadService.markForCaller(
      userId,
      restoredTask,
    )

    return { task: markedTask }
  }

  async removeOne(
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

    const task = await this.taskTrashRepository.selectTrashedAccessByNumber(
      projectId,
      number,
    )

    if (!task) throw new NotFoundException(TASK_NOT_IN_TRASH_MESSAGE)

    const isDeleted = await this.taskTrashRepository.deleteTrashed(
      task.id,
      projectId,
    )

    if (!isDeleted) throw new NotFoundException(TASK_NOT_IN_TRASH_MESSAGE)

    await this.announcePurge(projectId)
  }

  async removeAll(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<void> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const count = await this.taskTrashRepository.deleteAllTrashed(projectId)

    if (count > 0) await this.announcePurge(projectId)
  }

  private async announcePurge(projectId: string): Promise<void> {
    const event: TaskPurgedPayload = { projectId }

    await emitBusEvent(this.eventEmitter, TASK_BUS_EVENT.PURGED, event)
  }
}
