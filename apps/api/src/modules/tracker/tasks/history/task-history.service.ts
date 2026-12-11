import { Injectable } from '@nestjs/common'
import { PrismaService, type Prisma } from '@common/prisma'
import { toOlderThan } from '../tasks.utils'
import { FEED_ORDER } from '../tasks.constants'
import type { FeedCursor } from '../tasks.types'
import { TASK_EVENT_FEED_SELECT } from './task-history.constants'
import type { TaskEventFeedRow, TaskEventInput } from './task-history.types'

@Injectable()
export class TaskHistoryService {
  constructor(private readonly prisma: PrismaService) {}

  async record(
    events: readonly TaskEventInput[],
    client: Pick<Prisma.TransactionClient, 'taskEvent'>,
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
