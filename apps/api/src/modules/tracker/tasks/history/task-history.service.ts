import { Injectable } from '@nestjs/common'
import type { Prisma } from '@common/prisma'
import type { TaskEventInput } from './task-history.types'

@Injectable()
export class TaskHistoryService {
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
}
