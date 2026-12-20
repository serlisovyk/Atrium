import { Injectable } from '@nestjs/common'
import { OPEN_STATUS_CATEGORIES, STATUS_CATEGORY } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { ACTIVE_TASK, TRASHED_TASK } from '../active'
import {
  TASK_POINTS_SELECT,
  SPRINT_TASK_SELECT,
  TASK_ASSIGNMENT_SELECT,
} from './task-cascade.constants'
import type { AssignedTask, SprintTask, TaskPoints } from './task-cascade.types'

@Injectable()
export class TaskCascadeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async selectIdsInStatus(statusId: string): Promise<string[]> {
    const tasks = await this.prisma.db.task.findMany({
      where: { statusId, ...ACTIVE_TASK },
      select: { id: true },
    })

    return tasks.map(({ id }) => id)
  }

  async existsTrashedInStatus(statusId: string): Promise<boolean> {
    const count = await this.prisma.db.task.count({
      where: { statusId, ...TRASHED_TASK },
    })

    return count > 0
  }

  async updateStatusIncludingTrashed(
    sourceId: string,
    targetId: string,
  ): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { statusId: sourceId },
      data: { statusId: targetId },
    })
  }

  async updateClosedAtInStatusIncludingTrashed(
    statusId: string,
    closedAt: Date,
  ): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { statusId, closedAt: null },
      data: { closedAt },
    })
  }

  async updateClosedAtToNullInStatusIncludingTrashed(
    statusId: string,
  ): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { statusId, closedAt: { not: null } },
      data: { closedAt: null },
    })
  }

  selectRootPointsInSprint(sprintId: string): Promise<TaskPoints[]> {
    return this.prisma.db.task.findMany({
      where: { sprintId, parentId: null, ...ACTIVE_TASK },
      select: TASK_POINTS_SELECT,
    })
  }

  selectDoneRootPointsInSprint(sprintId: string): Promise<TaskPoints[]> {
    return this.prisma.db.task.findMany({
      where: {
        sprintId,
        parentId: null,
        ...ACTIVE_TASK,
        status: { category: STATUS_CATEGORY.DONE },
      },
      select: TASK_POINTS_SELECT,
    })
  }

  async selectOpenRootIdsInSprint(sprintId: string): Promise<string[]> {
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

  async selectSubtaskIdsInSprint(
    sprintId: string,
    parentIds: readonly string[],
  ): Promise<string[]> {
    const subtasks = await this.prisma.db.task.findMany({
      where: { sprintId, parentId: { in: [...parentIds] }, ...ACTIVE_TASK },
      select: { id: true },
    })

    return subtasks.map(({ id }) => id)
  }

  selectSubtasks(parentId: string): Promise<SprintTask[]> {
    return this.prisma.db.task.findMany({
      where: { parentId, ...ACTIVE_TASK },
      select: SPRINT_TASK_SELECT,
    })
  }

  async selectIdsInSprint(sprintId: string): Promise<string[]> {
    const tasks = await this.prisma.db.task.findMany({
      where: { sprintId, ...ACTIVE_TASK },
      select: { id: true },
    })

    return tasks.map(({ id }) => id)
  }

  async updateSprint(
    taskIds: readonly string[],
    sprintId: string | null,
  ): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { id: { in: [...taskIds] } },
      data: { sprintId },
    })
  }

  async updateSprintToNull(sprintId: string): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { sprintId, ...ACTIVE_TASK },
      data: { sprintId: null },
    })
  }

  selectAssignedInProjectIncludingTrashed(
    userId: string,
    projectId: string,
  ): Promise<AssignedTask[]> {
    return this.prisma.db.task.findMany({
      where: { projectId, assigneeId: userId },
      select: TASK_ASSIGNMENT_SELECT,
    })
  }

  selectAssignedInWorkspaceIncludingTrashed(
    userId: string,
    workspaceId: string,
  ): Promise<AssignedTask[]> {
    return this.prisma.db.task.findMany({
      where: { project: { workspaceId }, assigneeId: userId },
      select: TASK_ASSIGNMENT_SELECT,
    })
  }

  async updateAssigneeToNull(taskIds: readonly string[]): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { id: { in: [...taskIds] } },
      data: { assigneeId: null },
    })
  }
}
