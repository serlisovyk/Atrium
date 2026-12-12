import { ConflictException, Injectable } from '@nestjs/common'
import {
  SOCKET_EVENT,
  type StartTimerResponse,
  type StopTimerResponse,
  type TimeEntry,
  type Timer,
  type TimerStartedEvent,
  type TimerStoppedEvent,
} from '@atrium/shared'
import { RealtimeService } from '@modules/realtime'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import {
  isUniqueConstraintError,
  PrismaService,
  type DbClient,
} from '@common/prisma'
import { toDateOnly } from '@shared/utils'
import { toTimer, toWholeMinutes } from './task-timers.utils'
import { TASK_TIMER_SELECT, TIMER_CONFLICT_MESSAGE } from './task-timers.constants'
import type { ClosedTimer, TaskTimerRow } from './task-timers.types'

@Injectable()
export class TaskTimersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtimeService: RealtimeService,
    private readonly timeEntriesService: TimeEntriesService,
  ) {}

  async findCurrent(userId: string): Promise<Timer | null> {
    const row = await this.findRow(userId)

    if (!row) return null

    return toTimer(row)
  }

  async start(
    userId: string,
    taskId: string,
    date: string,
  ): Promise<StartTimerResponse> {
    const first = await this.startOnce(userId, taskId, date)

    if (first) return first

    const second = await this.startOnce(userId, taskId, date)

    if (second) return second

    throw new ConflictException(TIMER_CONFLICT_MESSAGE)
  }

  async stop(userId: string): Promise<StopTimerResponse | null> {
    const running = await this.findRow(userId)

    if (!running) return null

    const now = new Date()

    const closed = await this.prisma.$transaction((transaction) =>
      this.close(running, now, transaction),
    )

    if (!closed) return null

    const entry = await this.announceStop(closed)

    return { entry }
  }

  private async startOnce(
    userId: string,
    taskId: string,
    date: string,
  ): Promise<StartTimerResponse | null> {
    const running = await this.findRow(userId)

    if (running?.taskId === taskId) return { timer: toTimer(running), entry: null }

    const now = new Date()

    try {
      const { closed, row } = await this.prisma.$transaction(async (transaction) => {
        const previous = await this.closeRunning(running, now, transaction)

        const created = await transaction.taskTimer.create({
          data: { userId, taskId, date: new Date(date), startedAt: now },
          select: TASK_TIMER_SELECT,
        })

        return { closed: previous, row: created }
      })

      const entry = await this.announceStop(closed)

      const timer = toTimer(row)

      const event: TimerStartedEvent = { timer }

      this.realtimeService.toUser(userId, SOCKET_EVENT.TIMER_STARTED, event)

      return { timer, entry }
    } catch (error) {
      if (isUniqueConstraintError(error)) return null

      throw error
    }
  }

  private findRow(userId: string): Promise<TaskTimerRow | null> {
    return this.prisma.taskTimer.findUnique({
      where: { userId },
      select: TASK_TIMER_SELECT,
    })
  }

  private async closeRunning(
    running: TaskTimerRow | null,
    now: Date,
    client: DbClient<'taskTimer' | 'timeEntry'>,
  ): Promise<ClosedTimer | null> {
    if (!running) return null

    return this.close(running, now, client)
  }

  private async close(
    timer: TaskTimerRow,
    now: Date,
    client: DbClient<'taskTimer' | 'timeEntry'>,
  ): Promise<ClosedTimer | null> {
    const { count } = await client.taskTimer.deleteMany({ where: { id: timer.id } })

    if (count === 0) return null

    const minutes = toWholeMinutes(timer.startedAt, now)

    if (minutes < 1) return { timer, entry: null }

    const entry = await this.timeEntriesService.create(
      timer.taskId,
      timer.userId,
      { date: toDateOnly(timer.date), minutes, note: '' },
      client,
    )

    return { timer, entry }
  }

  private async announceStop(closed: ClosedTimer | null): Promise<TimeEntry | null> {
    if (!closed) return null

    const { timer, entry: row } = closed
    const { userId, taskId, task } = timer

    const entry = await this.presentEntry(row)

    const event: TimerStoppedEvent = { taskId, entry }

    this.realtimeService.toUser(userId, SOCKET_EVENT.TIMER_STOPPED, event)

    if (entry) {
      this.realtimeService.publishToProject(
        task.projectId,
        SOCKET_EVENT.TIME_ENTRY_CREATED,
        { projectId: task.projectId, taskId, entry },
      )
    }

    return entry
  }

  private async presentEntry(row: ClosedTimer['entry']): Promise<TimeEntry | null> {
    if (!row) return null

    return this.timeEntriesService.present(row)
  }
}
