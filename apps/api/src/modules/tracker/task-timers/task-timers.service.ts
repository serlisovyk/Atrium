import { ConflictException, Injectable, Logger } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  type StartTimerResponse,
  type StopTimerResponse,
  type TimeEntry,
  type Timer,
} from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import { isUniqueConstraintError, PrismaService } from '@common/prisma'
import { TASK_TIMER_BUS_EVENT } from '@shared/constants'
import { toDateOnly } from '@shared/utils'
import { TaskTimersRepository } from './task-timers.repository'
import { findPresented, toTimer, toWholeMinutes } from './task-timers.utils'
import { FORGOTTEN_TIMER_MS, TIMER_CONFLICT_MESSAGE } from './task-timers.constants'
import type {
  ClosedTimer,
  StartedTimer,
  StopSource,
  TaskTimerDiscardedPayload,
  TaskTimerRow,
  TaskTimerStartedPayload,
  TaskTimerStoppedPayload,
  TimerRef,
  TimerStart,
} from './task-timers.types'

@Injectable()
export class TaskTimersService {
  private readonly logger = new Logger(TaskTimersService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly taskTimersRepository: TaskTimersRepository,
    private readonly eventEmitter: EventEmitter2,
    private readonly timeEntriesService: TimeEntriesService,
    private readonly projectAccessService: ProjectAccessService,
  ) {}

  async findCurrent(userId: string): Promise<Timer | null> {
    const row = await this.findRow(userId)

    if (!row) return null

    return toTimer(row)
  }

  async start(request: TimerStart): Promise<StartTimerResponse> {
    const first = await this.startOnce(request)

    if (first) return first

    const second = await this.startOnce(request)

    if (second) return second

    throw new ConflictException(TIMER_CONFLICT_MESSAGE)
  }

  async stop(userId: string): Promise<StopTimerResponse | null> {
    const running = await this.findRow(userId)

    if (!running) return null

    const now = new Date()

    const closed = await this.prisma.runTransaction(() => this.close(running, now))

    if (!closed) return null

    const [entry = null] = await this.announce([closed], 'request')

    return { entry }
  }

  async closeInProject(projectId: string): Promise<ClosedTimer[]> {
    const rows = await this.taskTimersRepository.selectRowsInProject(projectId)

    return this.closeRows(rows)
  }

  async closeOnTasks(taskIds: readonly string[]): Promise<ClosedTimer[]> {
    if (taskIds.length === 0) return []

    const rows = await this.taskTimersRepository.selectRowsOnTasks(taskIds)

    return this.closeRows(rows)
  }

  async closeOfUserInWorkspace(
    userId: string,
    workspaceId: string,
  ): Promise<ClosedTimer[]> {
    const rows = await this.taskTimersRepository.selectRowsOfUserInWorkspace(
      userId,
      workspaceId,
    )

    return this.closeRows(rows)
  }

  async closeOfUserInProject(
    userId: string,
    projectId: string,
  ): Promise<ClosedTimer[]> {
    const rows = await this.taskTimersRepository.selectRowsOfUserInProject(
      userId,
      projectId,
    )

    return this.closeRows(rows)
  }

  async stopForgotten(): Promise<number> {
    const cutoff = new Date(Date.now() - FORGOTTEN_TIMER_MS)

    const rows = await this.taskTimersRepository.selectRowsStartedBefore(cutoff)

    const closed: ClosedTimer[] = []

    try {
      for (const row of rows) {
        const stoppedAt = new Date(row.startedAt.getTime() + FORGOTTEN_TIMER_MS)

        const timer = await this.prisma.runTransaction(() =>
          this.close(row, stoppedAt),
        )

        if (timer) closed.push(timer)
      }
    } finally {
      await this.announceStops(closed)
    }

    return closed.length
  }

  async announceStops(closed: readonly ClosedTimer[]): Promise<void> {
    try {
      await this.announce(closed, 'server')
    } catch (error) {
      this.logger.error(error)
    }
  }

  findInProject(projectId: string): Promise<TimerRef[]> {
    return this.taskTimersRepository.selectRefsInProject(projectId)
  }

  async announceDiscarded(timers: readonly TimerRef[]): Promise<void> {
    for (const { userId, taskId } of timers) {
      const event: TaskTimerDiscardedPayload = { userId, taskId }

      await this.eventEmitter.emitAsync(TASK_TIMER_BUS_EVENT.DISCARDED, event)
    }
  }

  private async startOnce(request: TimerStart): Promise<StartTimerResponse | null> {
    const { userId, taskId } = request

    const running = await this.findRow(userId)

    if (running?.taskId === taskId) return { timer: toTimer(running), entry: null }

    const started = await this.createTimer(running, request, new Date())

    if (!started) return null

    const [entry = null] = await this.announce(started.closed, 'request')

    const timer = toTimer(started.row)

    const event: TaskTimerStartedPayload = { userId, timer }

    await this.eventEmitter.emitAsync(TASK_TIMER_BUS_EVENT.STARTED, event)

    return { timer, entry }
  }

  private async createTimer(
    running: TaskTimerRow | null,
    request: TimerStart,
    now: Date,
  ): Promise<StartedTimer | null> {
    const { userId, projectId, taskId, date } = request

    try {
      return await this.prisma.runTransaction(async () => {
        await this.projectAccessService.assertActive(projectId)

        const closed = await this.closeRunning(running, now)

        const row = await this.taskTimersRepository.insert({
          userId,
          taskId,
          date: new Date(date),
          startedAt: now,
        })

        return { closed, row }
      })
    } catch (error) {
      if (isUniqueConstraintError(error)) return null

      throw error
    }
  }

  private async closeRows(rows: readonly TaskTimerRow[]): Promise<ClosedTimer[]> {
    if (rows.length === 0) return []

    const now = new Date()

    const deletedIds = await this.taskTimersRepository.deleteByIds(
      rows.map(({ id }) => id),
    )

    const deleted = rows.filter(({ id }) => deletedIds.has(id))

    const entries = await this.timeEntriesService.createMany(
      deleted.flatMap((timer) => {
        const minutes = toWholeMinutes(timer.startedAt, now)

        if (minutes < 1) return []

        return [
          {
            taskId: timer.taskId,
            authorId: timer.userId,
            date: new Date(toDateOnly(timer.date)),
            minutes,
            note: '',
          },
        ]
      }),
    )

    const entryByAuthor = new Map(entries.map((entry) => [entry.authorId, entry]))

    return deleted.map((timer) => ({
      timer,
      entry: entryByAuthor.get(timer.userId) ?? null,
    }))
  }

  private findRow(userId: string): Promise<TaskTimerRow | null> {
    return this.taskTimersRepository.selectOfUser(userId)
  }

  private async closeRunning(
    running: TaskTimerRow | null,
    now: Date,
  ): Promise<ClosedTimer[]> {
    if (!running) return []

    const closed = await this.close(running, now)

    if (!closed) return []

    return [closed]
  }

  private async close(timer: TaskTimerRow, now: Date): Promise<ClosedTimer | null> {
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

  private async announce(
    closed: readonly ClosedTimer[],
    source: StopSource,
  ): Promise<(TimeEntry | null)[]> {
    const rows = closed.flatMap(({ entry }) => entry ?? [])

    const presented = await this.timeEntriesService.presentMany(rows)

    const byId = new Map(presented.map((entry) => [entry.id, entry]))

    const entries: (TimeEntry | null)[] = []

    for (const { timer, entry: row } of closed) {
      const entry = findPresented(row, byId)

      await this.announceStop(timer, entry, source)

      entries.push(entry)
    }

    return entries
  }

  private async announceStop(
    timer: TaskTimerRow,
    entry: TimeEntry | null,
    source: StopSource,
  ): Promise<void> {
    const { userId, taskId, task } = timer

    const event: TaskTimerStoppedPayload = {
      userId,
      taskId,
      projectId: task.projectId,
      entry,
      source,
    }

    await this.eventEmitter.emitAsync(TASK_TIMER_BUS_EVENT.STOPPED, event)
  }
}
