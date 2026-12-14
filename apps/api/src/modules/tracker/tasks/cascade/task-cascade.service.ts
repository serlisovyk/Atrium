import { Injectable } from '@nestjs/common'
import {
  OPEN_STATUS_CATEGORIES,
  STATUS_CATEGORY,
  TASK_EVENT_TYPE,
  type StatusCategory,
} from '@atrium/shared'
import { PrismaService, type Prisma } from '@common/prisma'
import { isClosedCategory } from '@shared/utils'
import { TaskHistoryService } from '../history'
import type { StatusRef } from './task-cascade.types'

@Injectable()
export class TaskCascadeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly taskHistoryService: TaskHistoryService,
  ) {}

  async findIdsInStatus(statusId: string): Promise<string[]> {
    const tasks = await this.prisma.db.task.findMany({
      where: { statusId },
      select: { id: true },
    })

    return tasks.map(({ id }) => id)
  }

  async moveToStatus(
    taskIds: readonly string[],
    source: StatusRef,
    target: StatusRef,
    actorId: string,
  ): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { statusId: source.id },
      data: { statusId: target.id },
    })

    await this.syncClosedAt(target.id, target.category)

    await this.taskHistoryService.record(
      taskIds.map((taskId) => ({
        taskId,
        actorId,
        type: TASK_EVENT_TYPE.STATUS_CHANGED,
        before: { statusId: source.id, category: source.category },
        after: { statusId: target.id, category: target.category },
      })),
    )
  }

  async syncClosedAt(statusId: string, category: StatusCategory): Promise<void> {
    if (isClosedCategory(category)) {
      await this.prisma.db.task.updateMany({
        where: { statusId, closedAt: null },
        data: { closedAt: new Date() },
      })

      return
    }

    await this.prisma.db.task.updateMany({
      where: { statusId, closedAt: { not: null } },
      data: { closedAt: null },
    })
  }

  async sumPoints(sprintId: string): Promise<number> {
    const tasks = await this.prisma.db.task.findMany({
      where: { sprintId, parentId: null },
      select: { points: true },
    })

    const total = tasks.reduce((sum, { points }) => sum + (points ?? 0), 0)

    return total
  }

  async sumDonePoints(sprintId: string): Promise<number> {
    const tasks = await this.prisma.db.task.findMany({
      where: {
        sprintId,
        parentId: null,
        status: { category: STATUS_CATEGORY.DONE },
      },
      select: { points: true },
    })

    const total = tasks.reduce((sum, { points }) => sum + (points ?? 0), 0)

    return total
  }

  async moveOpenTasks(
    sprintId: string,
    targetSprintId: string | null,
    actorId: string,
  ): Promise<number> {
    const parents = await this.prisma.db.task.findMany({
      where: {
        sprintId,
        parentId: null,
        status: { category: { in: [...OPEN_STATUS_CATEGORIES] } },
      },
      select: { id: true },
    })

    const parentIds = parents.map(({ id }) => id)

    if (parentIds.length === 0) return 0

    const subtasks = await this.prisma.db.task.findMany({
      where: { sprintId, parentId: { in: parentIds } },
      select: { id: true },
    })

    const taskIds = [...parentIds, ...subtasks.map(({ id }) => id)]

    await this.prisma.db.task.updateMany({
      where: { id: { in: taskIds } },
      data: { sprintId: targetSprintId },
    })

    await this.taskHistoryService.record(
      taskIds.map((taskId) => ({
        taskId,
        actorId,
        type: TASK_EVENT_TYPE.SPRINT_CHANGED,
        before: { sprintId },
        after: { sprintId: targetSprintId },
      })),
    )

    return taskIds.length
  }

  async setSubtasksSprint(
    parentId: string,
    sprintId: string | null,
    actorId: string,
  ): Promise<number> {
    const subtasks = await this.prisma.db.task.findMany({
      where: { parentId },
      select: { id: true, sprintId: true },
    })

    const changed = subtasks.filter((subtask) => subtask.sprintId !== sprintId)

    if (changed.length === 0) return 0

    await this.prisma.db.task.updateMany({
      where: { id: { in: changed.map(({ id }) => id) } },
      data: { sprintId },
    })

    await this.taskHistoryService.record(
      changed.map((subtask) => ({
        taskId: subtask.id,
        actorId,
        type: TASK_EVENT_TYPE.SPRINT_CHANGED,
        before: { sprintId: subtask.sprintId },
        after: { sprintId },
      })),
    )

    return changed.length
  }

  async clearSprint(sprintId: string, actorId: string): Promise<number> {
    const tasks = await this.prisma.db.task.findMany({
      where: { sprintId },
      select: { id: true },
    })

    if (tasks.length === 0) return 0

    await this.prisma.db.task.updateMany({
      where: { sprintId },
      data: { sprintId: null },
    })

    await this.taskHistoryService.record(
      tasks.map(({ id }) => ({
        taskId: id,
        actorId,
        type: TASK_EVENT_TYPE.SPRINT_CHANGED,
        before: { sprintId },
        after: { sprintId: null },
      })),
    )

    return tasks.length
  }

  async clearAssignee(
    userId: string,
    scope: Prisma.TaskWhereInput,
    actorId: string,
  ): Promise<string[]> {
    const tasks = await this.prisma.db.task.findMany({
      where: { ...scope, assigneeId: userId },
      select: { id: true, projectId: true },
    })

    if (tasks.length === 0) return []

    await this.prisma.db.task.updateMany({
      where: { id: { in: tasks.map(({ id }) => id) } },
      data: { assigneeId: null },
    })

    await this.taskHistoryService.record(
      tasks.map(({ id }) => ({
        taskId: id,
        actorId,
        type: TASK_EVENT_TYPE.ASSIGNEE_CHANGED,
        before: { assigneeId: userId },
        after: { assigneeId: null },
      })),
    )

    return [...new Set(tasks.map(({ projectId }) => projectId))]
  }
}
