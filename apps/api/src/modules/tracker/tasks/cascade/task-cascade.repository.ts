import { Injectable } from '@nestjs/common'
import { OPEN_STATUS_CATEGORIES, STATUS_CATEGORY } from '@atrium/shared'
import { PrismaService, type Prisma } from '@common/prisma'
import type { AssignedTask, SprintTask, TaskPoints } from './task-cascade.types'

@Injectable()
export class TaskCascadeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findIdsInStatus(statusId: string): Promise<string[]> {
    const tasks = await this.prisma.db.task.findMany({
      where: { statusId },
      select: { id: true },
    })

    return tasks.map(({ id }) => id)
  }

  async moveToStatus(sourceId: string, targetId: string): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { statusId: sourceId },
      data: { statusId: targetId },
    })
  }

  async closeOpenInStatus(statusId: string, closedAt: Date): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { statusId, closedAt: null },
      data: { closedAt },
    })
  }

  async reopenClosedInStatus(statusId: string): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { statusId, closedAt: { not: null } },
      data: { closedAt: null },
    })
  }

  findRootPointsInSprint(sprintId: string): Promise<TaskPoints[]> {
    return this.prisma.db.task.findMany({
      where: { sprintId, parentId: null },
      select: { points: true },
    })
  }

  findDoneRootPointsInSprint(sprintId: string): Promise<TaskPoints[]> {
    return this.prisma.db.task.findMany({
      where: {
        sprintId,
        parentId: null,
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
      where: { sprintId, parentId: { in: [...parentIds] } },
      select: { id: true },
    })

    return subtasks.map(({ id }) => id)
  }

  findSubtasks(parentId: string): Promise<SprintTask[]> {
    return this.prisma.db.task.findMany({
      where: { parentId },
      select: { id: true, sprintId: true },
    })
  }

  async findIdsInSprint(sprintId: string): Promise<string[]> {
    const tasks = await this.prisma.db.task.findMany({
      where: { sprintId },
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
      where: { sprintId },
      data: { sprintId: null },
    })
  }

  findAssigned(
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
