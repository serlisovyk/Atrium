import { SPRINT_STATE, type Sprint } from '@atrium/shared'
import { toDateOnly, toNameKey } from '@shared/utils'
import { ACTIVE_SPRINT_NAME, SPRINT_DEFAULT_NAME_PREFIX } from './sprints.constants'
import type { SprintRow } from './sprints.types'

export function toSprint(row: SprintRow): Sprint {
  const { startDate, endDate, createdAt, updatedAt, ...sprint } = row

  return {
    ...sprint,
    startDate: toDateOnly(startDate),
    endDate: toDateOnly(endDate),
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  }
}

export function isActiveSprintName(name: string): boolean {
  return toNameKey(name.trim()) === ACTIVE_SPRINT_NAME
}

export function isOpenSprint({ state }: SprintRow): boolean {
  return state !== SPRINT_STATE.COMPLETED
}

export function getUnknownSprintMessage(name: string): string {
  return `The project has no sprint named "${name.trim()}"`
}

export function getAmbiguousSprintMessage(name: string): string {
  return `Several sprints of the project are named "${name.trim()}": rename the planned ones in the web app, or send active for the running one`
}

export function getFinishedSprintMessage(name: string): string {
  return `The sprint "${name.trim()}" is finished: a task goes only into a planned or a running sprint`
}

export function toSprintDate(value: string | null | undefined) {
  if (value === null || value === undefined) return value

  return new Date(value)
}

export function toChangedSprintDate(
  changedDate: Date | null | undefined,
  storedDate: Date | null,
): Date | null {
  if (changedDate === undefined) return storedDate

  return changedDate
}

export function toToday(now: Date): Date {
  return new Date(toDateOnly(now))
}

export function toDefaultSprintName(number: number): string {
  return `${SPRINT_DEFAULT_NAME_PREFIX} ${number}`
}

export function areSprintDatesInOrder(
  startDate: Date | null | undefined,
  endDate: Date | null | undefined,
): boolean {
  if (!startDate || !endDate) return true

  const isInOrder = startDate.getTime() <= endDate.getTime()

  return isInOrder
}
