import { Injectable } from '@nestjs/common'
import { TASK_EVENT_TYPE } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { toOlderThan } from '../tasks-where.utils'
import { FEED_ORDER } from '../tasks.constants'
import type { FeedCursor } from '../tasks.types'
import { selectCompletionsByWeek, selectCycleStats } from './task-history.sql'
import {
  TASK_CHART_EVENT_ORDER,
  TASK_CHART_EVENT_SELECT,
  TASK_CHART_EVENT_TYPES,
  TASK_EVENT_FEED_SELECT,
  TASK_EVENT_TASK_SELECT,
} from './task-history.constants'
import type {
  CompletionsQuery,
  TaskChartEventRow,
  TaskCycleStats,
  TaskEventFeedRow,
  TaskEventInput,
  TaskEventTaskRow,
  TaskWeekCompletion,
} from './task-history.types'

@Injectable()
export class TaskHistoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async insertMany(events: readonly TaskEventInput[]): Promise<void> {
    await this.prisma.db.taskEvent.createMany({
      data: events.map(({ taskId, actorId, type, before, after }) => ({
        taskId,
        actorId,
        type,
        ...(before && { before }),
        ...(after && { after }),
      })),
    })
  }

  selectOfSprintChanges(sprintId: string): Promise<TaskEventTaskRow[]> {
    return this.prisma.db.taskEvent.findMany({
      where: {
        type: TASK_EVENT_TYPE.SPRINT_CHANGED,
        OR: [
          { before: { path: ['sprintId'], equals: sprintId } },
          { after: { path: ['sprintId'], equals: sprintId } },
        ],
      },
      select: TASK_EVENT_TASK_SELECT,
    })
  }

  selectChartEvents(taskIds: readonly string[]): Promise<TaskChartEventRow[]> {
    return this.prisma.db.taskEvent.findMany({
      where: {
        taskId: { in: [...taskIds] },
        type: { in: [...TASK_CHART_EVENT_TYPES] },
      },
      select: TASK_CHART_EVENT_SELECT,
      orderBy: [...TASK_CHART_EVENT_ORDER],
    })
  }

  selectCompletionsByWeek(query: CompletionsQuery): Promise<TaskWeekCompletion[]> {
    return this.prisma.db.$queryRaw<TaskWeekCompletion[]>(
      selectCompletionsByWeek(query),
    )
  }

  async selectCycleStats(
    query: CompletionsQuery,
  ): Promise<TaskCycleStats | undefined> {
    const [stats] = await this.prisma.db.$queryRaw<TaskCycleStats[]>(
      selectCycleStats(query),
    )

    return stats
  }

  selectFeedPage(
    taskId: string,
    size: number,
    before?: FeedCursor,
  ): Promise<TaskEventFeedRow[]> {
    return this.prisma.db.taskEvent.findMany({
      where: { taskId, ...toOlderThan(before) },
      select: TASK_EVENT_FEED_SELECT,
      orderBy: [...FEED_ORDER],
      take: size,
    })
  }
}
