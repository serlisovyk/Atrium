import { Injectable } from '@nestjs/common'
import type {
  CreateTimeEntryRequest,
  TaskFeedUser,
  TimeEntry,
  UpdateTimeEntryRequest,
} from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { isNotFoundError } from '@common/prisma'
import { TimeEntriesRepository } from './time-entries.repository'
import { toTimeEntry, toTimeEntryChanges } from './time-entries.utils'
import type {
  NewTimeEntry,
  TimeEntryAuthorSum,
  TimeEntryDaySum,
  TimeEntryPersonSum,
  TimeEntryRow,
} from './time-entries.types'

@Injectable()
export class TimeEntriesService {
  constructor(
    private readonly timeEntriesRepository: TimeEntriesRepository,
    private readonly usersService: UsersService,
  ) {}

  findPageOfTask(
    taskId: string,
    page: number,
    pageSize: number,
  ): Promise<TimeEntryRow[]> {
    return this.timeEntriesRepository.selectPageOfTask(taskId, page, pageSize)
  }

  findTotalOfTask(taskId: string): Promise<number> {
    return this.timeEntriesRepository.countOfTask(taskId)
  }

  findInTask(taskId: string, entryId: string): Promise<TimeEntryRow | null> {
    return this.timeEntriesRepository.selectInTask(taskId, entryId)
  }

  create(
    taskId: string,
    authorId: string,
    entry: CreateTimeEntryRequest,
  ): Promise<TimeEntryRow> {
    return this.timeEntriesRepository.insert({
      ...entry,
      date: new Date(entry.date),
      taskId,
      authorId,
    })
  }

  createMany(entries: NewTimeEntry[]): Promise<TimeEntryRow[]> {
    if (entries.length === 0) return Promise.resolve([])

    return this.timeEntriesRepository.insertManyAndReturn(entries)
  }

  async change(
    taskId: string,
    entryId: string,
    authorId: string,
    changes: UpdateTimeEntryRequest,
  ): Promise<TimeEntryRow | null> {
    try {
      return await this.timeEntriesRepository.update(
        taskId,
        entryId,
        authorId,
        toTimeEntryChanges(changes),
      )
    } catch (error) {
      if (isNotFoundError(error)) return null

      throw error
    }
  }

  remove(taskId: string, entryId: string, authorId: string): Promise<boolean> {
    return this.timeEntriesRepository.deleteOfAuthor(taskId, entryId, authorId)
  }

  async sumByTasks(
    taskIds: readonly string[],
  ): Promise<ReadonlyMap<string, number>> {
    const sums = new Map<string, number>()

    if (taskIds.length === 0) return sums

    const groups = await this.timeEntriesRepository.selectSumMinutesByTask(taskIds)

    for (const { taskId, _sum } of groups) sums.set(taskId, _sum.minutes ?? 0)

    return sums
  }

  async sumByProject(projectId: string, from: Date, to: Date): Promise<number> {
    const { _sum } = await this.timeEntriesRepository.selectSumMinutesInProject(
      projectId,
      from,
      to,
    )

    return _sum.minutes ?? 0
  }

  async sumByAuthor(
    projectId: string,
    from: Date,
    to: Date,
  ): Promise<TimeEntryPersonSum[]> {
    const groups = await this.timeEntriesRepository.selectSumMinutesByAuthor(
      projectId,
      from,
      to,
    )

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
    const groups = await this.timeEntriesRepository.selectSumMinutesByTaskAndAuthor(
      projectId,
      from,
      to,
    )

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

    const groups = await this.timeEntriesRepository.selectSumMinutesByTaskAuthorDay(
      taskIds,
      from,
      to,
    )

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
