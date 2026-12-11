import { Injectable } from '@nestjs/common'
import type { StatusCategory } from '@atrium/shared'
import { PrismaService, type Prisma } from '@common/prisma'
import { toOlderThan, toTaskChanges, toTaskSnapshot } from '../tasks.utils'
import { FEED_ORDER } from '../tasks.constants'
import type { FeedCursor } from '../tasks.types'
import { TASK_EVENT_FEED_SELECT } from './task-history.constants'
import type {
  TaskEventFeedRow,
  TaskEventInput,
  TaskPriorRow,
  TaskUpdatedRow,
} from './task-history.types'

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

  async recordChanges(
    actorId: string,
    prior: TaskPriorRow,
    updated: TaskUpdatedRow,
    category: StatusCategory,
    client: Pick<Prisma.TransactionClient, 'taskEvent'> = this.prisma,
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
