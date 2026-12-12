import { Injectable } from '@nestjs/common'
import type { CreateTimeEntryRequest, UpdateTimeEntryRequest } from '@atrium/shared'
import { isNotFoundError, PrismaService } from '@common/prisma'
import { toTimeEntryChanges } from './time-entries.utils'
import { TIME_ENTRY_ORDER, TIME_ENTRY_SELECT } from './time-entries.constants'
import type { TimeEntryRow } from './time-entries.types'

@Injectable()
export class TimeEntriesService {
  constructor(private readonly prisma: PrismaService) {}

  findByTask(taskId: string): Promise<TimeEntryRow[]> {
    return this.prisma.timeEntry.findMany({
      where: { taskId },
      select: TIME_ENTRY_SELECT,
      orderBy: [...TIME_ENTRY_ORDER],
    })
  }

  findInTask(taskId: string, entryId: string): Promise<TimeEntryRow | null> {
    return this.prisma.timeEntry.findFirst({
      where: { id: entryId, taskId },
      select: TIME_ENTRY_SELECT,
    })
  }

  create(
    taskId: string,
    authorId: string,
    entry: CreateTimeEntryRequest,
  ): Promise<TimeEntryRow> {
    return this.prisma.timeEntry.create({
      data: { ...entry, date: new Date(entry.date), taskId, authorId },
      select: TIME_ENTRY_SELECT,
    })
  }

  async update(
    taskId: string,
    entryId: string,
    authorId: string,
    changes: UpdateTimeEntryRequest,
  ): Promise<TimeEntryRow | null> {
    try {
      return await this.prisma.timeEntry.update({
        where: { id: entryId, taskId, authorId },
        data: toTimeEntryChanges(changes),
        select: TIME_ENTRY_SELECT,
      })
    } catch (error) {
      if (isNotFoundError(error)) return null

      throw error
    }
  }

  async remove(taskId: string, entryId: string, authorId: string): Promise<boolean> {
    const { count } = await this.prisma.timeEntry.deleteMany({
      where: { id: entryId, taskId, authorId },
    })

    const isRemoved = count > 0

    return isRemoved
  }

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

  async sumByProject(projectId: string, from: Date, to: Date): Promise<number> {
    const { _sum } = await this.prisma.timeEntry.aggregate({
      where: { task: { projectId }, date: { gte: from, lte: to } },
      _sum: { minutes: true },
    })

    return _sum.minutes ?? 0
  }
}
