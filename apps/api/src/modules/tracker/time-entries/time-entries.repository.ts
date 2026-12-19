import { Injectable } from '@nestjs/common'
import { ACTIVE_TASK } from '@modules/tracker/tasks/active'
import { PrismaService } from '@common/prisma'
import { TIME_ENTRY_ORDER, TIME_ENTRY_SELECT } from './time-entries.constants'
import type {
  NewTimeEntry,
  TimeEntryChanges,
  TimeEntryRow,
} from './time-entries.types'

@Injectable()
export class TimeEntriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  selectPageOfTask(
    taskId: string,
    page: number,
    pageSize: number,
  ): Promise<TimeEntryRow[]> {
    return this.prisma.db.timeEntry.findMany({
      where: { taskId },
      select: TIME_ENTRY_SELECT,
      orderBy: [...TIME_ENTRY_ORDER],
      skip: (page - 1) * pageSize,
      take: pageSize,
    })
  }

  countOfTask(taskId: string): Promise<number> {
    return this.prisma.db.timeEntry.count({ where: { taskId } })
  }

  selectInTask(taskId: string, entryId: string): Promise<TimeEntryRow | null> {
    return this.prisma.db.timeEntry.findFirst({
      where: { id: entryId, taskId },
      select: TIME_ENTRY_SELECT,
    })
  }

  insert(data: NewTimeEntry): Promise<TimeEntryRow> {
    return this.prisma.db.timeEntry.create({ data, select: TIME_ENTRY_SELECT })
  }

  insertManyAndReturn(data: NewTimeEntry[]): Promise<TimeEntryRow[]> {
    return this.prisma.db.timeEntry.createManyAndReturn({
      data,
      select: TIME_ENTRY_SELECT,
    })
  }

  update(
    taskId: string,
    entryId: string,
    authorId: string,
    changes: TimeEntryChanges,
  ): Promise<TimeEntryRow> {
    return this.prisma.db.timeEntry.update({
      where: { id: entryId, taskId, authorId },
      data: changes,
      select: TIME_ENTRY_SELECT,
    })
  }

  async deleteOfAuthor(
    taskId: string,
    entryId: string,
    authorId: string,
  ): Promise<boolean> {
    const { count } = await this.prisma.db.timeEntry.deleteMany({
      where: { id: entryId, taskId, authorId },
    })

    return count > 0
  }

  selectSumMinutesByTask(taskIds: readonly string[]) {
    return this.prisma.db.timeEntry.groupBy({
      by: ['taskId'],
      where: { taskId: { in: [...taskIds] } },
      _sum: { minutes: true },
    })
  }

  selectSumMinutesInProject(projectId: string, from: Date, to: Date) {
    return this.prisma.db.timeEntry.aggregate({
      where: { task: { projectId, ...ACTIVE_TASK }, date: { gte: from, lte: to } },
      _sum: { minutes: true },
    })
  }

  selectSumMinutesByAuthor(projectId: string, from: Date, to: Date) {
    return this.prisma.db.timeEntry.groupBy({
      by: ['authorId'],
      where: { task: { projectId, ...ACTIVE_TASK }, date: { gte: from, lte: to } },
      _sum: { minutes: true },
    })
  }

  selectSumMinutesByTaskAndAuthor(projectId: string, from: Date, to: Date) {
    return this.prisma.db.timeEntry.groupBy({
      by: ['taskId', 'authorId'],
      where: { task: { projectId, ...ACTIVE_TASK }, date: { gte: from, lte: to } },
      _sum: { minutes: true },
    })
  }

  selectSumMinutesByTaskAuthorDay(taskIds: readonly string[], from: Date, to: Date) {
    return this.prisma.db.timeEntry.groupBy({
      by: ['taskId', 'authorId', 'date'],
      where: { taskId: { in: [...taskIds] }, date: { gte: from, lte: to } },
      _sum: { minutes: true },
    })
  }
}
