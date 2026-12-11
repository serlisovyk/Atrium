import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'

@Injectable()
export class TimeEntriesService {
  constructor(private readonly prisma: PrismaService) {}

  async sumByTasks(
    taskIds: readonly string[],
  ): Promise<ReadonlyMap<string, number>> {
    const sums = new Map<string, number>()

    if (taskIds.length === 0) return sums

    const groups = await this.prisma.timeEntry.groupBy({
      by: ['taskId'],
      where: { taskId: { in: [...taskIds] } },
      _sum: { minutes: true },
    })

    for (const { taskId, _sum } of groups) sums.set(taskId, _sum.minutes ?? 0)

    return sums
  }
}
