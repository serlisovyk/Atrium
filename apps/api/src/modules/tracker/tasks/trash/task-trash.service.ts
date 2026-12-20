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
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { TASK_BUS_EVENT } from '@shared/constants'
import { TasksReadService } from '../tasks-read.service'
import { TasksRepository } from '../tasks.repository'
import { canDeleteTask } from '../tasks-access.utils'
import { toParentIds } from '../tasks.utils'
import {
  PARENT_IN_TRASH_MESSAGE,
  TASK_FORBIDDEN_MESSAGE,
  TASK_NOT_FOUND_MESSAGE,
  TASK_NOT_IN_TRASH_MESSAGE,
} from '../tasks.constants'
import type { TaskPurgedPayload, TaskRestoredPayload } from '../tasks.types'
import { TaskHistoryService } from '../history'
import { toTrashedTasks } from './task-trash.utils'

@Injectable()
export class TaskTrashService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tasksRepository: TasksRepository,
    private readonly projectAccessService: ProjectAccessService,
    private readonly tasksReadService: TasksReadService,
    private readonly taskHistoryService: TaskHistoryService,
    private readonly usersService: UsersService,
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
      this.tasksRepository.selectTrashedPage(projectId, page, pageSize),
      this.tasksRepository.countTrashed(projectId),
    ])

    const personIds = new Set(rows.flatMap(({ deletedById }) => deletedById ?? []))

    const [people, subtaskCounts] = await Promise.all([
      this.usersService.findSummariesByIds([...personIds]),
      this.tasksRepository.selectTrashedSubtaskCounts(rows.map(({ id }) => id)),
    ])

    const tasks = toTrashedTasks(
      rows,
      key,
      new Map(people.map((person) => [person.id, person])),
      subtaskCounts,
    )

    return { tasks, total, page, pageSize }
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

    const task = await this.tasksRepository.selectTrashedAccessByNumber(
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
      const isRestored = await this.tasksRepository.updateRestored(
        task.id,
        projectId,
        deletedAt,
      )

      if (!isRestored) throw new NotFoundException(TASK_NOT_IN_TRASH_MESSAGE)

      const subtaskCount = await this.tasksRepository.updateSubtasksRestored(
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
      parentIds: toParentIds([restored.row.parentId]),
    }

    await this.eventEmitter.emitAsync(TASK_BUS_EVENT.RESTORED, event)

    return { task: await this.tasksReadService.markForCaller(userId, restoredTask) }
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

    const task = await this.tasksRepository.selectTrashedAccessByNumber(
      projectId,
      number,
    )

    if (!task) throw new NotFoundException(TASK_NOT_IN_TRASH_MESSAGE)

    const isDeleted = await this.tasksRepository.deleteTrashed(task.id, projectId)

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

    const count = await this.tasksRepository.deleteAllTrashed(projectId)

    if (count > 0) await this.announcePurge(projectId)
  }

  private async announcePurge(projectId: string): Promise<void> {
    const event: TaskPurgedPayload = { projectId }

    await this.eventEmitter.emitAsync(TASK_BUS_EVENT.PURGED, event)
  }
}
