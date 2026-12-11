import { Injectable } from '@nestjs/common'
import {
  OPEN_STATUS_CATEGORIES,
  STATUS_CATEGORY,
  TASK_EVENT_TYPE,
  type StatusCategory,
} from '@atrium/shared'
import { PrismaService, type Prisma, type DbClient } from '@common/prisma'
import { isClosedCategory } from '@shared/utils'
import { TaskHistoryService } from '../history'
import type { StatusRef } from './task-cascade.types'

@Injectable()
export class TaskCascadeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly taskHistoryService: TaskHistoryService,
  ) {}

  async findIdsInStatus(
    statusId: string,
    client: DbClient<'task'> = this.prisma,
  ): Promise<string[]> {
    const tasks = await client.task.findMany({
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
    client: DbClient<'task' | 'taskEvent'> = this.prisma,
  ): Promise<void> {
    await client.task.updateMany({
      where: { statusId: source.id },
      data: { statusId: target.id },
    })

    await this.syncClosedAt(target.id, target.category, client)

    await this.taskHistoryService.record(
      taskIds.map((taskId) => ({
        taskId,
        actorId,
        type: TASK_EVENT_TYPE.STATUS_CHANGED,
        before: { statusId: source.id, category: source.category },
        after: { statusId: target.id, category: target.category },
      })),
      client,
    )
  }

  async syncClosedAt(
    statusId: string,
    category: StatusCategory,
    client: DbClient<'task'> = this.prisma,
  ): Promise<void> {
    if (isClosedCategory(category)) {
      await client.task.updateMany({
        where: { statusId, closedAt: null },
        data: { closedAt: new Date() },
      })

      return
    }

    await client.task.updateMany({
      where: { statusId, closedAt: { not: null } },
      data: { closedAt: null },
    })
  }

  async sumPoints(
    sprintId: string,
    client: DbClient<'task'> = this.prisma,
  ): Promise<number> {
    const tasks = await client.task.findMany({
      where: { sprintId, parentId: null },
      select: { points: true },
    })

    const total = tasks.reduce((sum, { points }) => sum + (points ?? 0), 0)

    return total
  }

  async sumDonePoints(
    sprintId: string,
    client: DbClient<'task'> = this.prisma,
  ): Promise<number> {
    const tasks = await client.task.findMany({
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
    client: DbClient<'task' | 'taskEvent'> = this.prisma,
  ): Promise<number> {
    const parents = await client.task.findMany({
      where: {
        sprintId,
        parentId: null,
        status: { category: { in: [...OPEN_STATUS_CATEGORIES] } },
      },
      select: { id: true },
    })

    const parentIds = parents.map(({ id }) => id)

    if (parentIds.length === 0) return 0

    const subtasks = await client.task.findMany({
      where: { sprintId, parentId: { in: parentIds } },
      select: { id: true },
    })

    const taskIds = [...parentIds, ...subtasks.map(({ id }) => id)]

    await client.task.updateMany({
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
      client,
    )

    return taskIds.length
  }

  async setSubtasksSprint(
    parentId: string,
    sprintId: string | null,
    actorId: string,
    client: DbClient<'task' | 'taskEvent'> = this.prisma,
  ): Promise<number> {
    const subtasks = await client.task.findMany({
      where: { parentId },
      select: { id: true, sprintId: true },
    })

    const changed = subtasks.filter((subtask) => subtask.sprintId !== sprintId)

    if (changed.length === 0) return 0

    await client.task.updateMany({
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
      client,
    )

    return changed.length
  }

  async clearSprint(
    sprintId: string,
    actorId: string,
    client: DbClient<'task' | 'taskEvent'> = this.prisma,
  ): Promise<number> {
    const tasks = await client.task.findMany({
      where: { sprintId },
      select: { id: true },
    })

    if (tasks.length === 0) return 0

    await client.task.updateMany({ where: { sprintId }, data: { sprintId: null } })

    await this.taskHistoryService.record(
      tasks.map(({ id }) => ({
        taskId: id,
        actorId,
        type: TASK_EVENT_TYPE.SPRINT_CHANGED,
        before: { sprintId },
        after: { sprintId: null },
      })),
      client,
    )

    return tasks.length
  }

  async clearAssignee(
    userId: string,
    scope: Prisma.TaskWhereInput,
    actorId: string,
    client: DbClient<'task' | 'taskEvent'> = this.prisma,
  ): Promise<string[]> {
    const tasks = await client.task.findMany({
      where: { ...scope, assigneeId: userId },
      select: { id: true, projectId: true },
    })

    if (tasks.length === 0) return []

    await client.task.updateMany({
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
      client,
    )

    return [...new Set(tasks.map(({ projectId }) => projectId))]
  }
}
