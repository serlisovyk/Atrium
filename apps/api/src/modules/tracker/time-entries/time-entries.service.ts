import { Injectable } from '@nestjs/common'
import type {
  CreateTimeEntryRequest,
  TaskFeedUser,
  TimeEntry,
  UpdateTimeEntryRequest,
} from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { isNotFoundError, PrismaService, type DbClient } from '@common/prisma'
import { toTimeEntry, toTimeEntryChanges } from './time-entries.utils'
import { TIME_ENTRY_ORDER, TIME_ENTRY_SELECT } from './time-entries.constants'
import type {
  TimeEntryAuthorSum,
  TimeEntryDaySum,
  TimeEntryPersonSum,
  TimeEntryRow,
} from './time-entries.types'

@Injectable()
export class TimeEntriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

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
    client: DbClient<'timeEntry'> = this.prisma,
  ): Promise<TimeEntryRow> {
    return client.timeEntry.create({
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

  async sumByAuthor(
    projectId: string,
    from: Date,
    to: Date,
  ): Promise<TimeEntryPersonSum[]> {
    const groups = await this.prisma.timeEntry.groupBy({
      by: ['authorId'],
      where: { task: { projectId }, date: { gte: from, lte: to } },
      _sum: { minutes: true },
    })

    return groups.map(({ authorId, _sum }) => ({
      authorId,
      minutes: _sum.minutes ?? 0,
    }))
  }

  async sumByTaskAndAuthor(
    projectId: string,
    from: Date,
    to: Date,
  ): Promise<TimeEntryAuthorSum[]> {
    const groups = await this.prisma.timeEntry.groupBy({
      by: ['taskId', 'authorId'],
      where: { task: { projectId }, date: { gte: from, lte: to } },
      _sum: { minutes: true },
    })

    return groups.map(({ taskId, authorId, _sum }) => ({
      taskId,
      authorId,
      minutes: _sum.minutes ?? 0,
    }))
  }

  async sumByTaskAuthorDay(
    taskIds: readonly string[],
    from: Date,
    to: Date,
  ): Promise<TimeEntryDaySum[]> {
    if (taskIds.length === 0) return []

    const groups = await this.prisma.timeEntry.groupBy({
      by: ['taskId', 'authorId', 'date'],
      where: { taskId: { in: [...taskIds] }, date: { gte: from, lte: to } },
      _sum: { minutes: true },
    })

    return groups.map(({ taskId, authorId, date, _sum }) => ({
      taskId,
      authorId,
      date,
      minutes: _sum.minutes ?? 0,
    }))
  }

  async present(row: TimeEntryRow): Promise<TimeEntry> {
    const authors = await this.findAuthors([row])

    return toTimeEntry(row, authors.get(row.authorId) ?? null)
  }

  async presentMany(rows: readonly TimeEntryRow[]): Promise<TimeEntry[]> {
    const authors = await this.findAuthors(rows)

    const entries = rows.map((row) =>
      toTimeEntry(row, authors.get(row.authorId) ?? null),
    )

    return entries
  }

  private async findAuthors(
    rows: readonly TimeEntryRow[],
  ): Promise<ReadonlyMap<string, TaskFeedUser>> {
    const authorIds = [...new Set(rows.map(({ authorId }) => authorId))]

    const users = await this.usersService.findSummariesByIds(authorIds)

    return new Map(users.map(({ id, name }) => [id, { id, name }]))
  }
}
