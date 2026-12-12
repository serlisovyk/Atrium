import { Injectable } from '@nestjs/common'
import { TASK_EVENT_TYPE, type StatusCategory } from '@atrium/shared'
import { PrismaService, type DbClient } from '@common/prisma'
import { toOlderThan, toTaskChanges, toTaskSnapshot } from '../tasks.utils'
import { FEED_ORDER } from '../tasks.constants'
import type { FeedCursor } from '../tasks.types'
import {
  EMPTY_CYCLE_STATS,
  TASK_CHART_EVENT_ORDER,
  TASK_CHART_EVENT_SELECT,
  TASK_CHART_EVENT_TYPES,
  TASK_EVENT_FEED_SELECT,
} from './task-history.constants'
import type {
  TaskChartEventRow,
  TaskCycleStats,
  TaskEventFeedRow,
  TaskEventInput,
  TaskPriorRow,
  TaskUpdatedRow,
  TaskWeekCompletion,
} from './task-history.types'
import { selectCompletionsByWeek, selectCycleStats } from './task-history.sql'

@Injectable()
export class TaskHistoryService {
  constructor(private readonly prisma: PrismaService) {}

  async record(
    events: readonly TaskEventInput[],
    client: DbClient<'taskEvent'>,
  ): Promise<void> {
    if (events.length === 0) return

    await client.taskEvent.createMany({
      data: events.map(({ taskId, actorId, type, before, after }) => ({
        taskId,
        actorId,
        type,
        ...(before && { before }),
        ...(after && { after }),
      })),
    })
  }

  async recordChanges(
    actorId: string,
    prior: TaskPriorRow,
    updated: TaskUpdatedRow,
    category: StatusCategory,
    client: DbClient<'taskEvent'> = this.prisma,
  ): Promise<void> {
    const changes = toTaskChanges(
      toTaskSnapshot(prior, prior.status.category),
      toTaskSnapshot(updated, category),
    )

    await this.record(
      changes.map((change) => ({ ...change, taskId: updated.id, actorId })),
      client,
    )
  }

  async findSprintTaskIds(sprintId: string): Promise<string[]> {
    const events = await this.prisma.taskEvent.findMany({
      where: {
        type: TASK_EVENT_TYPE.SPRINT_CHANGED,
        OR: [
          { before: { path: ['sprintId'], equals: sprintId } },
          { after: { path: ['sprintId'], equals: sprintId } },
        ],
      },
      select: { taskId: true },
    })

    const taskIds = new Set(events.map(({ taskId }) => taskId))

    const uniqueIds = [...taskIds]

    return uniqueIds
  }

  findChartEvents(taskIds: readonly string[]): Promise<TaskChartEventRow[]> {
    return this.prisma.taskEvent.findMany({
      where: {
        taskId: { in: [...taskIds] },
        type: { in: [...TASK_CHART_EVENT_TYPES] },
      },
      select: TASK_CHART_EVENT_SELECT,
      orderBy: [...TASK_CHART_EVENT_ORDER],
    })
  }

  findCompletionsByWeek(
    projectId: string,
    doneStatusIds: readonly string[],
    from: string,
    timeZone: string,
  ): Promise<TaskWeekCompletion[]> {
    const query = { projectId, doneStatusIds, from, timeZone }

    return this.prisma.$queryRaw<TaskWeekCompletion[]>(
      selectCompletionsByWeek(query),
    )
  }

  async findCycleStats(
    projectId: string,
    doneStatusIds: readonly string[],
    from: string,
    timeZone: string,
  ): Promise<TaskCycleStats> {
    const query = { projectId, doneStatusIds, from, timeZone }

    const [stats] = await this.prisma.$queryRaw<TaskCycleStats[]>(
      selectCycleStats(query),
    )

    return stats ?? EMPTY_CYCLE_STATS
  }

  findFeedPage(
    taskId: string,
    size: number,
    before?: FeedCursor,
  ): Promise<TaskEventFeedRow[]> {
    return this.prisma.taskEvent.findMany({
      where: { taskId, ...(before && toOlderThan(before)) },
      select: TASK_EVENT_FEED_SELECT,
      orderBy: [...FEED_ORDER],
      take: size,
    })
  }
}
