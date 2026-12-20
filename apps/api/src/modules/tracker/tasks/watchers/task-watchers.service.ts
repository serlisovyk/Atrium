import { Injectable } from '@nestjs/common'
import { toDistinctIds } from '@shared/utils'
import { TaskWatchersRepository } from './task-watchers.repository'
import { toWatchStates } from './task-watchers.utils'
import type { TaskWatchState } from './task-watchers.types'

@Injectable()
export class TaskWatchersService {
  constructor(private readonly taskWatchersRepository: TaskWatchersRepository) {}

  async watch(userId: string, taskId: string): Promise<void> {
    await this.taskWatchersRepository.insert(taskId, [userId], null)

    await this.taskWatchersRepository.updateUnwatchedAtToNull(taskId, userId)
  }

  async unwatch(userId: string, taskId: string): Promise<void> {
    const unwatchedAt = new Date()

    await this.taskWatchersRepository.insert(taskId, [userId], unwatchedAt)

    await this.taskWatchersRepository.updateUnwatchedAt(taskId, userId, unwatchedAt)
  }

  async autoWatch(
    taskId: string,
    candidates: readonly (string | null)[],
  ): Promise<void> {
    const userIds = toDistinctIds(candidates)

    if (userIds.length === 0) return

    await this.taskWatchersRepository.insert(taskId, userIds, null)
  }

  async findWatcherIds(taskId: string): Promise<string[]> {
    const watchers = await this.taskWatchersRepository.selectWatchers(taskId)

    return watchers.map(({ userId }) => userId)
  }

  async findStates(
    userId: string,
    taskIds: readonly string[],
  ): Promise<ReadonlyMap<string, TaskWatchState>> {
    if (taskIds.length === 0) return new Map()

    const [counts, watched] = await Promise.all([
      this.taskWatchersRepository.countWatchers(taskIds),
      this.taskWatchersRepository.selectWatchedBy(userId, taskIds),
    ])

    return toWatchStates(counts, watched)
  }

  removeOfMember(userId: string, workspaceId: string): Promise<void> {
    return this.taskWatchersRepository.deleteOfMember(userId, workspaceId)
  }

  removeOfProjects(userId: string, projectIds: string[]): Promise<void> {
    return this.taskWatchersRepository.deleteOfProjects(userId, projectIds)
  }

  removeOfGuest(userId: string, projectId: string): Promise<void> {
    return this.taskWatchersRepository.deleteOfGuest(userId, projectId)
  }
}
