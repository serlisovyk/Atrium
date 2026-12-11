import type { Sprint } from '@atrium/shared'
import { DATE_ONLY_LENGTH, SPRINT_DEFAULT_NAME_PREFIX } from './sprints.constants'
import type { SprintRow } from './sprints.types'

export function toDateOnly(date: Date | null): string | null {
  return date?.toISOString().slice(0, DATE_ONLY_LENGTH) ?? null
}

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

export function toSprintDate(value: string | null | undefined) {
  if (value === null || value === undefined) return value

  return new Date(value)
}

export function toToday(now: Date): Date {
  return new Date(now.toISOString().slice(0, DATE_ONLY_LENGTH))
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
