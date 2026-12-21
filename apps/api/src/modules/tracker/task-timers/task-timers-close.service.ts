import { Injectable } from '@nestjs/common'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import { toDateOnly } from '@shared/utils'
import { TaskTimersRepository } from './task-timers.repository'
import { toTimeEntryInputs, toWholeMinutes } from './task-timers.utils'
import type { ClosedTimer, TaskTimerRow } from './task-timers.types'

@Injectable()
export class TaskTimersCloseService {
  constructor(
    private readonly taskTimersRepository: TaskTimersRepository,
    private readonly timeEntriesService: TimeEntriesService,
  ) {}

  async closeRows(rows: readonly TaskTimerRow[]): Promise<ClosedTimer[]> {
    if (rows.length === 0) return []

    const now = new Date()

    const deletedIds = await this.taskTimersRepository.deleteByIds(
      rows.map(({ id }) => id),
    )

    const deleted = rows.filter(({ id }) => deletedIds.has(id))

    const inputs = toTimeEntryInputs(deleted, now)

    const entries = await this.timeEntriesService.createMany(inputs)

    const entryByAuthor = new Map(entries.map((entry) => [entry.authorId, entry]))

    return deleted.map((timer) => ({
      timer,
      entry: entryByAuthor.get(timer.userId) ?? null,
    }))
  }

  async closeRunning(
    running: TaskTimerRow | null,
    now: Date,
  ): Promise<ClosedTimer[]> {
    if (!running) return []

    const closed = await this.close(running, now)

    if (!closed) return []

    return [closed]
  }

  async close(timer: TaskTimerRow, now: Date): Promise<ClosedTimer | null> {
    const isDeleted = await this.taskTimersRepository.deleteById(timer.id)

    if (!isDeleted) return null

    const minutes = toWholeMinutes(timer.startedAt, now)

    if (minutes < 1) return { timer, entry: null }

    const entry = await this.timeEntriesService.create(timer.taskId, timer.userId, {
      date: toDateOnly(timer.date),
      minutes,
      note: '',
    })

    return { timer, entry }
  }
}
