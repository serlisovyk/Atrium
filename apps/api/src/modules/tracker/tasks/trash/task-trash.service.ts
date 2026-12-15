import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import {
  ERROR_CODE,
  SOCKET_EVENT,
  TASK_EVENT_TYPE,
  type TaskResponse,
  type TrashResponse,
} from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { RealtimeService } from '@modules/realtime'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { TasksEventsService } from '../tasks-events.service'
import { TasksReadService } from '../tasks-read.service'
import { TasksRepository } from '../tasks.repository'
import { canDeleteTask } from '../tasks.utils'
import {
  PARENT_IN_TRASH_MESSAGE,
  TASK_FORBIDDEN_MESSAGE,
  TASK_NOT_FOUND_MESSAGE,
  TASK_NOT_IN_TRASH_MESSAGE,
} from '../tasks.constants'
import { TaskHistoryService } from '../history'
import { toTrashedTasks } from './task-trash.utils'

@Injectable()
export class TaskTrashService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tasksRepository: TasksRepository,
    private readonly projectAccessService: ProjectAccessService,
    private readonly tasksReadService: TasksReadService,
    private readonly tasksEventsService: TasksEventsService,
    private readonly taskHistoryService: TaskHistoryService,
    private readonly usersService: UsersService,
    private readonly realtimeService: RealtimeService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<TrashResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const rows = await this.tasksRepository.findTrashed(projectId)

    const personIds = new Set(rows.flatMap(({ deletedById }) => deletedById ?? []))

    const people = await this.usersService.findSummariesByIds([...personIds])

    const tasks = toTrashedTasks(
      rows,
      key,
      new Map(people.map((person) => [person.id, person])),
    )

    return { tasks }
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

    const task = await this.tasksRepository.findTrashedAccessByNumber(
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
      const isRestored = await this.tasksRepository.markRestored(
        task.id,
        projectId,
        deletedAt,
      )

      if (!isRestored) throw new NotFoundException(TASK_NOT_IN_TRASH_MESSAGE)

      const subtaskCount = await this.tasksRepository.markSubtasksRestored(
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

      const row = await this.tasksRepository.findInProject(projectId, task.id)

      return { row, subtaskCount }
    })

    if (!restored.row) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    const restoredTask = await this.tasksReadService.presentTask(key, restored.row)

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_RESTORED, {
      projectId,
      task: restoredTask,
    })

    if (restored.subtaskCount > 0) this.realtimeService.publishResync(projectId)

    await this.tasksEventsService.publishParents(key, projectId, [
      restored.row.parentId,
    ])

    return { task: restoredTask }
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

    const task = await this.tasksRepository.findTrashedAccessByNumber(
      projectId,
      number,
    )

    if (!task) throw new NotFoundException(TASK_NOT_IN_TRASH_MESSAGE)

    const isDeleted = await this.tasksRepository.deleteTrashed(task.id, projectId)

    if (!isDeleted) throw new NotFoundException(TASK_NOT_IN_TRASH_MESSAGE)

    this.publishChanged(projectId)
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

    if (count > 0) this.publishChanged(projectId)
  }

  private publishChanged(projectId: string): void {
    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TRASH_CHANGED, {
      projectId,
    })
  }
}
