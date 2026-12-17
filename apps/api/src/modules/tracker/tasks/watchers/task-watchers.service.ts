import { Injectable } from '@nestjs/common'
import { TaskWatchersRepository } from './task-watchers.repository'
import { toUserIds, toWatchStates } from './task-watchers.utils'
import type { TaskWatchState } from './task-watchers.types'

@Injectable()
export class TaskWatchersService {
  constructor(private readonly taskWatchersRepository: TaskWatchersRepository) {}

  async watch(userId: string, taskId: string): Promise<void> {
    await this.taskWatchersRepository.insert(taskId, [userId], null)

    await this.taskWatchersRepository.clearUnwatched(taskId, userId)
  }

  async unwatch(userId: string, taskId: string): Promise<void> {
    const unwatchedAt = new Date()

    await this.taskWatchersRepository.insert(taskId, [userId], unwatchedAt)

    await this.taskWatchersRepository.markUnwatched(taskId, userId, unwatchedAt)
  }

  async autoWatch(
    taskId: string,
    candidates: readonly (string | null)[],
  ): Promise<void> {
    const userIds = toUserIds(candidates)

    if (userIds.length === 0) return

    await this.taskWatchersRepository.insert(taskId, userIds, null)
  }

  async findWatcherIds(taskId: string): Promise<string[]> {
    const watchers = await this.taskWatchersRepository.findWatchers(taskId)

    return watchers.map(({ userId }) => userId)
  }

  async findStates(
    userId: string,
    taskIds: readonly string[],
  ): Promise<ReadonlyMap<string, TaskWatchState>> {
    if (taskIds.length === 0) return new Map()

    const [counts, watched] = await Promise.all([
      this.taskWatchersRepository.countWatchers(taskIds),
      this.taskWatchersRepository.findWatchedBy(userId, taskIds),
    ])

    return toWatchStates(counts, watched)
  }

  deleteOfMember(userId: string, workspaceId: string): Promise<void> {
    return this.taskWatchersRepository.deleteOfMember(userId, workspaceId)
  }

  deleteOfProjects(userId: string, projectIds: string[]): Promise<void> {
    return this.taskWatchersRepository.deleteOfProjects(userId, projectIds)
  }

  deleteOfGuest(userId: string, projectId: string): Promise<void> {
    return this.taskWatchersRepository.deleteOfGuest(userId, projectId)
  }
}
