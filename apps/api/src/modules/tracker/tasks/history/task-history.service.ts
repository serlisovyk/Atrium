import { Injectable } from '@nestjs/common'
import type { StatusCategory } from '@atrium/shared'
import type { FeedCursor } from '../tasks.types'
import { TaskHistoryRepository } from './task-history.repository'
import { toTaskChanges, toTaskSnapshot } from './task-history.utils'
import { EMPTY_CYCLE_STATS } from './task-history.constants'
import type {
  TaskChartEventRow,
  TaskCycleStats,
  TaskEventFeedRow,
  TaskEventInput,
  TaskPriorRow,
  TaskUpdatedRow,
  TaskWeekCompletion,
} from './task-history.types'

@Injectable()
export class TaskHistoryService {
  constructor(private readonly taskHistoryRepository: TaskHistoryRepository) {}

  async record(events: readonly TaskEventInput[]): Promise<void> {
    if (events.length === 0) return

    await this.taskHistoryRepository.insertMany(events)
  }

  async recordChanges(
    actorId: string,
    prior: TaskPriorRow,
    updated: TaskUpdatedRow,
    category: StatusCategory,
  ): Promise<void> {
    const changes = toTaskChanges(
      toTaskSnapshot(prior, prior.status.category),
      toTaskSnapshot(updated, category),
    )

    await this.record(
      changes.map((change) => ({ ...change, taskId: updated.id, actorId })),
    )
  }

  async findSprintTaskIds(sprintId: string): Promise<string[]> {
    const events = await this.taskHistoryRepository.selectOfSprintChanges(sprintId)

    const taskIds = new Set(events.map(({ taskId }) => taskId))

    const uniqueIds = [...taskIds]

    return uniqueIds
  }

  findChartEvents(taskIds: readonly string[]): Promise<TaskChartEventRow[]> {
    return this.taskHistoryRepository.selectChartEvents(taskIds)
  }

  findCompletionsByWeek(
    projectId: string,
    doneStatusIds: readonly string[],
    from: string,
    timeZone: string,
  ): Promise<TaskWeekCompletion[]> {
    const query = { projectId, doneStatusIds, from, timeZone }

    return this.taskHistoryRepository.selectCompletionsByWeek(query)
  }

  async findCycleStats(
    projectId: string,
    doneStatusIds: readonly string[],
    from: string,
    timeZone: string,
  ): Promise<TaskCycleStats> {
    const query = { projectId, doneStatusIds, from, timeZone }

    const stats = await this.taskHistoryRepository.selectCycleStats(query)

    return stats ?? EMPTY_CYCLE_STATS
  }

  findFeedPage(
    taskId: string,
    size: number,
    before?: FeedCursor,
  ): Promise<TaskEventFeedRow[]> {
    return this.taskHistoryRepository.selectFeedPage(taskId, size, before)
  }
}
