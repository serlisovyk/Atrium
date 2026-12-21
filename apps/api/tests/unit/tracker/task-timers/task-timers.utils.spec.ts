import { describe, expect, test } from 'vitest'
import { TIMER_STOP_SOURCE } from '@modules/tracker/task-timers'
import type { TaskTimerRow } from '@modules/tracker/task-timers/task-timers.types'
import {
  toStoppedPayload,
  toTimeEntryInputs,
} from '@modules/tracker/task-timers/task-timers.utils'
import { MS_PER_MINUTE } from '@shared/constants'

const STARTED_AT = new Date('2026-12-01T10:00:00.000Z')

function timerOf(taskId: string, userId: string): TaskTimerRow {
  return {
    taskId,
    userId,
    startedAt: STARTED_AT,
    date: new Date('2026-12-01T00:00:00.000Z'),
  } as TaskTimerRow
}

describe('toTimeEntryInputs', () => {
  test('makes an entry of the whole minutes of each timer, dated by the timer', () => {
    const stoppedAt = new Date(+STARTED_AT + 5 * MS_PER_MINUTE + 30_000)

    expect(toTimeEntryInputs([timerOf('task-1', 'user-1')], stoppedAt)).toEqual([
      {
        taskId: 'task-1',
        authorId: 'user-1',
        date: new Date('2026-12-01'),
        minutes: 5,
        note: '',
      },
    ])
  })

  test('skips a timer that ran less than a minute', () => {
    const stoppedAt = new Date(+STARTED_AT + 59_000)

    expect(toTimeEntryInputs([timerOf('task-1', 'user-1')], stoppedAt)).toEqual([])
  })
})

describe('toStoppedPayload', () => {
  test('names the person, the task, its project, the entry and the source', () => {
    const timer = {
      ...timerOf('task-1', 'user-1'),
      task: { projectId: 'project-1' },
    }

    expect(
      toStoppedPayload(timer as TaskTimerRow, null, TIMER_STOP_SOURCE.SERVER),
    ).toEqual({
      userId: 'user-1',
      taskId: 'task-1',
      projectId: 'project-1',
      entry: null,
      source: 'server',
    })
  })
})
