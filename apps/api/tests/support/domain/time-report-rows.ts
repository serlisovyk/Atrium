import { TASK_EVENT_TYPE } from '@atrium/shared'
import type { ChartEvent } from '@modules/tracker/sprints/charts'
import type { SprintRow } from '@modules/tracker/sprints/sprints.types'
import { UNKNOWN_ID } from '@tests/support/constants'

export const SPRINT_ID = UNKNOWN_ID

export const NEXT_SPRINT_ID = '0195d6c0-0000-7000-8000-000000000002'

export const OWEN = '0195d6c0-0000-7000-8000-0000000000a1'

export const ADA = '0195d6c0-0000-7000-8000-0000000000a2'

export const NOW = new Date('2026-12-17T12:00:00.000Z')

export interface TaskSeed {
  id: string
  number?: number
  estimateMinutes?: number | null
  parentId?: string | null
  sprintId?: string | null
}

export function taskRow(seed: TaskSeed) {
  const number = seed.number ?? 1

  return {
    id: seed.id,
    number,
    title: `Task ${number}`,
    estimateMinutes: seed.estimateMinutes ?? null,
    parentId: seed.parentId ?? null,
    sprintId: seed.sprintId ?? null,
  }
}

export function sprintMove(
  taskId: string,
  day: string,
  before: string | null,
  after: string | null,
  isCompletionMove = false,
): ChartEvent {
  return {
    taskId,
    at: new Date(`${day}T10:00:00.000Z`),
    day,
    isCompletionMove,
    change: {
      type: TASK_EVENT_TYPE.SPRINT_CHANGED,
      before: { sprintId: before },
      after: { sprintId: after },
    },
  }
}

export function sprintRow(changes: Partial<SprintRow> = {}): SprintRow {
  return {
    id: SPRINT_ID,
    number: 1,
    name: 'Sprint 1',
    goal: '',
    startDate: new Date('2026-12-14'),
    endDate: new Date('2026-12-18'),
    state: 'active',
    startPoints: null,
    completedPoints: null,
    createdAt: new Date('2026-12-10T00:00:00.000Z'),
    updatedAt: new Date('2026-12-10T00:00:00.000Z'),
    ...changes,
  }
}
