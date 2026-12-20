import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import type { TaskSubtaskCountRow } from '../tasks.types'
import { TRASHED_TASK } from '../active'
import { toTrashListWhere } from './task-trash.utils'
import {
  TASK_RESTORATION,
  TRASH_ORDER,
  TRASHED_ACCESS_SELECT,
  TRASHED_TASK_SELECT,
} from './task-trash.constants'
import type { TrashedAccessRow, TrashedTaskRow } from './task-trash.types'

@Injectable()
export class TaskTrashRepository {
  constructor(private readonly prisma: PrismaService) {}

  async updateRestored(
    taskId: string,
    projectId: string,
    deletedAt: Date,
  ): Promise<boolean> {
    const { count } = await this.prisma.db.task.updateMany({
      where: { id: taskId, projectId, deletedAt },
      data: TASK_RESTORATION,
    })

    return count > 0
  }

  async updateSubtasksRestored(
    parentId: string,
    projectId: string,
    deletedAt: Date,
  ): Promise<number> {
    const { count } = await this.prisma.db.task.updateMany({
      where: { parentId, projectId, deletedAt },
      data: TASK_RESTORATION,
    })

    return count
  }

  async deleteTrashed(taskId: string, projectId: string): Promise<boolean> {
    const { count } = await this.prisma.db.task.deleteMany({
      where: { id: taskId, projectId, ...TRASHED_TASK },
    })

    return count > 0
  }

  async deleteAllTrashed(projectId: string): Promise<number> {
    const { count } = await this.prisma.db.task.deleteMany({
      where: { projectId, ...TRASHED_TASK },
    })

    return count
  }

  selectTrashedPage(
    projectId: string,
    page: number,
    pageSize: number,
  ): Promise<TrashedTaskRow[]> {
    return this.prisma.db.task.findMany({
      where: toTrashListWhere(projectId),
      select: TRASHED_TASK_SELECT,
      orderBy: [...TRASH_ORDER],
      skip: (page - 1) * pageSize,
      take: pageSize,
    })
  }

  countTrashed(projectId: string): Promise<number> {
    return this.prisma.db.task.count({ where: toTrashListWhere(projectId) })
  }

  async selectTrashedSubtaskCounts(
    parentIds: readonly string[],
  ): Promise<TaskSubtaskCountRow[]> {
    const groups = await this.prisma.db.task.groupBy({
      by: ['parentId'],
      where: { parentId: { in: [...parentIds] }, deletedWithParent: true },
      _count: { _all: true },
    })

    return groups.map(({ parentId, _count }) => ({ parentId, count: _count._all }))
  }

  selectTrashedAccessByNumber(
    projectId: string,
    number: number,
  ): Promise<TrashedAccessRow | null> {
    return this.prisma.db.task.findFirst({
      where: { projectId, number, ...TRASHED_TASK },
      select: TRASHED_ACCESS_SELECT,
    })
  }
}
