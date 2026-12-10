import { Injectable } from '@nestjs/common'
import { TASK_EVENT_TYPE } from '@atrium/shared'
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

  async clearAssignee(
    userId: string,
    scope: Prisma.TaskWhereInput,
    actorId: string,
    client: Pick<Prisma.TransactionClient, 'task' | 'taskEvent'>,
  ): Promise<string[]> {
    const tasks = await client.task.findMany({
      where: { ...scope, assigneeId: userId },
      select: { id: true, projectId: true },
    })

    if (tasks.length === 0) return []

    await client.task.updateMany({
      where: { id: { in: tasks.map(({ id }) => id) } },
      data: { assigneeId: null },
    })

    await this.record(
      tasks.map(({ id }) => ({
        taskId: id,
        actorId,
        type: TASK_EVENT_TYPE.ASSIGNEE_CHANGED,
        before: { assigneeId: userId },
        after: { assigneeId: null },
      })),
      client,
    )

    return [...new Set(tasks.map(({ projectId }) => projectId))]
  }
}
