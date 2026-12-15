import { Injectable } from '@nestjs/common'
import { OPEN_STATUS_CATEGORIES, STATUS_CATEGORY } from '@atrium/shared'
import { PrismaService, type Prisma } from '@common/prisma'
import { ACTIVE_TASK } from '../tasks.constants'
import type { AssignedTask, SprintTask, TaskPoints } from './task-cascade.types'

@Injectable()
export class TaskCascadeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findIdsInStatus(statusId: string): Promise<string[]> {
    const tasks = await this.prisma.db.task.findMany({
      where: { statusId, ...ACTIVE_TASK },
      select: { id: true },
    })

    return tasks.map(({ id }) => id)
  }

  async hasTrashedInStatus(statusId: string): Promise<boolean> {
    const count = await this.prisma.db.task.count({
      where: { statusId, deletedAt: { not: null } },
    })

    return count > 0
  }

  async moveToStatusIncludingTrashed(
    sourceId: string,
    targetId: string,
  ): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { statusId: sourceId },
      data: { statusId: targetId },
    })
  }

  async closeOpenInStatusIncludingTrashed(
    statusId: string,
    closedAt: Date,
  ): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { statusId, closedAt: null },
      data: { closedAt },
    })
  }

  async reopenClosedInStatusIncludingTrashed(statusId: string): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { statusId, closedAt: { not: null } },
      data: { closedAt: null },
    })
  }

  findRootPointsInSprint(sprintId: string): Promise<TaskPoints[]> {
    return this.prisma.db.task.findMany({
      where: { sprintId, parentId: null, ...ACTIVE_TASK },
      select: { points: true },
    })
  }

  findDoneRootPointsInSprint(sprintId: string): Promise<TaskPoints[]> {
    return this.prisma.db.task.findMany({
      where: {
        sprintId,
        parentId: null,
        ...ACTIVE_TASK,
        status: { category: STATUS_CATEGORY.DONE },
      },
      select: { points: true },
    })
  }

  async findOpenRootIdsInSprint(sprintId: string): Promise<string[]> {
    const parents = await this.prisma.db.task.findMany({
      where: {
        sprintId,
        parentId: null,
        ...ACTIVE_TASK,
        status: { category: { in: [...OPEN_STATUS_CATEGORIES] } },
      },
      select: { id: true },
    })

    return parents.map(({ id }) => id)
  }

  async findSubtaskIdsInSprint(
    sprintId: string,
    parentIds: readonly string[],
  ): Promise<string[]> {
    const subtasks = await this.prisma.db.task.findMany({
      where: { sprintId, parentId: { in: [...parentIds] }, ...ACTIVE_TASK },
      select: { id: true },
    })

    return subtasks.map(({ id }) => id)
  }

  findSubtasks(parentId: string): Promise<SprintTask[]> {
    return this.prisma.db.task.findMany({
      where: { parentId, ...ACTIVE_TASK },
      select: { id: true, sprintId: true },
    })
  }

  async findIdsInSprint(sprintId: string): Promise<string[]> {
    const tasks = await this.prisma.db.task.findMany({
      where: { sprintId, ...ACTIVE_TASK },
      select: { id: true },
    })

    return tasks.map(({ id }) => id)
  }

  async setSprint(
    taskIds: readonly string[],
    sprintId: string | null,
  ): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { id: { in: [...taskIds] } },
      data: { sprintId },
    })
  }

  async clearSprint(sprintId: string): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { sprintId, ...ACTIVE_TASK },
      data: { sprintId: null },
    })
  }

  findAssignedIncludingTrashed(
    userId: string,
    scope: Prisma.TaskWhereInput,
  ): Promise<AssignedTask[]> {
    return this.prisma.db.task.findMany({
      where: { ...scope, assigneeId: userId },
      select: { id: true, projectId: true },
    })
  }

  async clearAssignee(taskIds: readonly string[]): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { id: { in: [...taskIds] } },
      data: { assigneeId: null },
    })
  }
}
