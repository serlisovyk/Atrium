import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { WATCHER_SELECT, WATCHED_SELECT } from './task-watchers.constants'
import type { WatchedRef, WatcherRef } from './task-watchers.types'

@Injectable()
export class TaskWatchersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async insert(
    taskId: string,
    userIds: readonly string[],
    unwatchedAt: Date | null,
  ): Promise<void> {
    await this.prisma.db.taskWatcher.createMany({
      data: userIds.map((userId) => ({ taskId, userId, unwatchedAt })),
      skipDuplicates: true,
    })
  }

  async updateUnwatchedAtToNull(taskId: string, userId: string): Promise<void> {
    await this.prisma.db.taskWatcher.updateMany({
      where: { taskId, userId },
      data: { unwatchedAt: null },
    })
  }

  async updateUnwatchedAt(
    taskId: string,
    userId: string,
    unwatchedAt: Date,
  ): Promise<void> {
    await this.prisma.db.taskWatcher.updateMany({
      where: { taskId, userId, unwatchedAt: null },
      data: { unwatchedAt },
    })
  }

  selectWatchers(taskId: string): Promise<WatcherRef[]> {
    return this.prisma.db.taskWatcher.findMany({
      where: { taskId, unwatchedAt: null },
      select: WATCHER_SELECT,
    })
  }

  countWatchers(taskIds: readonly string[]) {
    return this.prisma.db.taskWatcher.groupBy({
      by: ['taskId'],
      where: { taskId: { in: [...taskIds] }, unwatchedAt: null },
      _count: { _all: true },
    })
  }

  selectWatchedBy(
    userId: string,
    taskIds: readonly string[],
  ): Promise<WatchedRef[]> {
    return this.prisma.db.taskWatcher.findMany({
      where: { userId, taskId: { in: [...taskIds] }, unwatchedAt: null },
      select: WATCHED_SELECT,
    })
  }

  async deleteOfMember(userId: string, workspaceId: string): Promise<void> {
    await this.prisma.db.taskWatcher.deleteMany({
      where: { userId, task: { project: { workspaceId } } },
    })
  }

  async deleteOfProjects(userId: string, projectIds: string[]): Promise<void> {
    await this.prisma.db.taskWatcher.deleteMany({
      where: { userId, task: { projectId: { in: projectIds } } },
    })
  }

  async deleteOfGuest(userId: string, projectId: string): Promise<void> {
    await this.prisma.db.taskWatcher.deleteMany({
      where: { userId, task: { projectId } },
    })
  }
}
