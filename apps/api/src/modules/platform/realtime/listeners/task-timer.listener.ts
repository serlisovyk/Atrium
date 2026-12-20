import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import {
  SOCKET_EVENT,
  type TimeEntryEvent,
  type TimerStartedEvent,
  type TimerStoppedEvent,
} from '@atrium/shared'
import {
  TIMER_STOP_SOURCE,
  type TaskTimerDiscardedPayload,
  type TaskTimerStartedPayload,
  type TaskTimerStoppedPayload,
} from '@modules/tracker/task-timers'
import { TASK_TIMER_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class TaskTimerListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnEvent(TASK_TIMER_BUS_EVENT.STARTED)
  onStarted(event: TaskTimerStartedPayload): void {
    const { userId, timer } = event

    const started: TimerStartedEvent = { timer }

    this.realtimeService.toUser(userId, SOCKET_EVENT.TIMER_STARTED, started)
  }

  @OnEvent(TASK_TIMER_BUS_EVENT.STOPPED)
  onStopped(event: TaskTimerStoppedPayload): void {
    const { userId, taskId, projectId, entry, source } = event

    const stopped: TimerStoppedEvent = { taskId, entry }

    this.realtimeService.toUser(userId, SOCKET_EVENT.TIMER_STOPPED, stopped)

    if (!entry) return

    if (source === TIMER_STOP_SOURCE.REQUEST) {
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

  @OnEvent(TASK_TIMER_BUS_EVENT.DISCARDED)
  onDiscarded(event: TaskTimerDiscardedPayload): void {
    const { userId, taskId } = event

    const discarded: TimerStoppedEvent = { taskId, entry: null }

    this.realtimeService.toUser(userId, SOCKET_EVENT.TIMER_STOPPED, discarded)
  }
}
