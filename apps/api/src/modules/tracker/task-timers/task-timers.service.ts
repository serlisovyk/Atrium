import { ConflictException, Injectable, Logger } from '@nestjs/common'
import {
  SOCKET_EVENT,
  type StartTimerResponse,
  type StopTimerResponse,
  type TimeEntry,
  type TimeEntryEvent,
  type Timer,
  type TimerStartedEvent,
  type TimerStoppedEvent,
} from '@atrium/shared'
import { RealtimeService } from '@modules/realtime'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import {
  isUniqueConstraintError,
  PrismaService,
  type DbClient,
  type Prisma,
} from '@common/prisma'
import { toDateOnly } from '@shared/utils'
import { findPresented, toTimer, toWholeMinutes } from './task-timers.utils'
import {
  TASK_TIMER_SELECT,
  TIMER_CONFLICT_MESSAGE,
  TIMER_REF_SELECT,
} from './task-timers.constants'
import type {
  ClosedTimer,
  StartedTimer,
  StopSource,
  TaskTimerRow,
  TimerRef,
  TimerStart,
} from './task-timers.types'

@Injectable()
export class TaskTimersService {
  private readonly logger = new Logger(TaskTimersService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly realtimeService: RealtimeService,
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

    const closed = await this.prisma.$transaction((transaction) =>
      this.close(running, now, transaction),
    )

    if (!closed) return null

    const [entry = null] = await this.announce([closed], 'request')

    return { entry }
  }

  closeInProject(
    projectId: string,
    client: DbClient<'taskTimer' | 'timeEntry'>,
  ): Promise<ClosedTimer[]> {
    return this.closeWhere({ task: { projectId } }, client)
  }

  closeOfUserInWorkspace(
    userId: string,
    workspaceId: string,
    client: DbClient<'taskTimer' | 'timeEntry'>,
  ): Promise<ClosedTimer[]> {
    return this.closeWhere({ userId, task: { project: { workspaceId } } }, client)
  }

  closeOfUserInProject(
    userId: string,
    projectId: string,
    client: DbClient<'taskTimer' | 'timeEntry'>,
  ): Promise<ClosedTimer[]> {
    return this.closeWhere({ userId, task: { projectId } }, client)
  }

  async announceStops(closed: readonly ClosedTimer[]): Promise<void> {
    try {
      await this.announce(closed, 'server')
    } catch (error) {
      this.logger.error(error)
    }
  }

  findOnTasks(
    taskIds: readonly string[],
    client: DbClient<'taskTimer'> = this.prisma,
  ): Promise<TimerRef[]> {
    if (taskIds.length === 0) return Promise.resolve([])

    return client.taskTimer.findMany({
      where: { taskId: { in: [...taskIds] } },
      select: TIMER_REF_SELECT,
    })
  }

  findInProject(
    projectId: string,
    client: DbClient<'taskTimer'> = this.prisma,
  ): Promise<TimerRef[]> {
    return client.taskTimer.findMany({
      where: { task: { projectId } },
      select: TIMER_REF_SELECT,
    })
  }

  publishDiscarded(timers: readonly TimerRef[]): void {
    for (const { userId, taskId } of timers) {
      const event: TimerStoppedEvent = { taskId, entry: null }

      this.realtimeService.toUser(userId, SOCKET_EVENT.TIMER_STOPPED, event)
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

    const event: TimerStartedEvent = { timer }

    this.realtimeService.toUser(userId, SOCKET_EVENT.TIMER_STARTED, event)

    return { timer, entry }
  }

  private async createTimer(
    running: TaskTimerRow | null,
    request: TimerStart,
    now: Date,
  ): Promise<StartedTimer | null> {
    const { userId, projectId, taskId, date } = request

    try {
      return await this.prisma.$transaction(async (transaction) => {
        await this.projectAccessService.assertActive(projectId, transaction)

        const closed = await this.closeRunning(running, now, transaction)

        const row = await transaction.taskTimer.create({
          data: { userId, taskId, date: new Date(date), startedAt: now },
          select: TASK_TIMER_SELECT,
        })

        return { closed, row }
      })
    } catch (error) {
      if (isUniqueConstraintError(error)) return null

      throw error
    }
  }

  private async closeWhere(
    where: Prisma.TaskTimerWhereInput,
    client: DbClient<'taskTimer' | 'timeEntry'>,
  ): Promise<ClosedTimer[]> {
    const rows = await client.taskTimer.findMany({
      where,
      select: TASK_TIMER_SELECT,
    })

    const now = new Date()

    const closed: ClosedTimer[] = []

    for (const row of rows) {
      const timer = await this.close(row, now, client)

      if (timer) closed.push(timer)
    }

    return closed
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
  ): Promise<ClosedTimer[]> {
    if (!running) return []

    const closed = await this.close(running, now, client)

    if (!closed) return []

    return [closed]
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

      this.publishStop(timer, entry, source)

      entries.push(entry)
    }

    return entries
  }

  private publishStop(
    timer: TaskTimerRow,
    entry: TimeEntry | null,
    source: StopSource,
  ): void {
    const { userId, taskId, task } = timer

    const stopped: TimerStoppedEvent = { taskId, entry }

    this.realtimeService.toUser(userId, SOCKET_EVENT.TIMER_STOPPED, stopped)

    if (!entry) return

    const { projectId } = task

    if (source === 'request') {
      this.realtimeService.publishToProject(
        projectId,
        SOCKET_EVENT.TIME_ENTRY_CREATED,
        { projectId, taskId, entry },
      )

      return
    }

    const created: TimeEntryEvent = { originId: null, projectId, taskId, entry }

    this.realtimeService.toProject(
      projectId,
      SOCKET_EVENT.TIME_ENTRY_CREATED,
      created,
    )
  }
}
