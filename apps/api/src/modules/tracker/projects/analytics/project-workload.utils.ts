import type { AnalyticsPeriod, WorkloadCounts, WorkloadPerson } from '@atrium/shared'
import type { TaskAssigneeLoad, TaskLoadRange } from '@modules/tracker/tasks'
import type { TimeEntryPersonSum } from '@modules/tracker/time-entries'
import { DAY_FORMAT_LOCALE } from '@shared/constants'
import { addDays } from '@shared/utils'
import { EMPTY_WORKLOAD_COUNTS } from './project-analytics.constants'
import type {
  AnalyticsRange,
  WorkloadInput,
  WorkloadRows,
} from './project-analytics.types'

export function toPeriod(range: AnalyticsRange): AnalyticsPeriod {
  const { from, to, weeks, timeZone } = range

  return { from, to, weeks, timeZone }
}

export function toLoadRange(period: AnalyticsPeriod): TaskLoadRange {
  const { from, to, timeZone } = period

  return {
    today: to,
    closedFrom: toDayStart(from, timeZone),
    closedTo: toDayStart(addDays(to, 1), timeZone),
  }
}

export function toPersonIds(
  loads: readonly TaskAssigneeLoad[],
  sums: readonly TimeEntryPersonSum[],
): string[] {
  const assigneeIds = loads.map(({ assigneeId }) => assigneeId)

  const authorIds = sums.map(({ authorId }) => authorId)

  const ids = new Set([...assigneeIds, ...authorIds])

  return [...ids].filter((id) => id !== null)
}

function toCounts(load: TaskAssigneeLoad | undefined): WorkloadCounts {
  if (!load) return { ...EMPTY_WORKLOAD_COUNTS }

  const { openTasks, openEstimateMinutes, overdueTasks, closedTasks } = load

  return { openTasks, openEstimateMinutes, overdueTasks, closedTasks }
}

function compareNames(first: string | null, second: string | null): number {
  if (first === second) return 0

  if (first === null) return 1

  if (second === null) return -1

  return first.localeCompare(second)
}

function comparePeople(first: WorkloadPerson, second: WorkloadPerson): number {
  return (
    second.openTasks - first.openTasks ||
    second.openEstimateMinutes - first.openEstimateMinutes ||
    compareNames(first.name, second.name)
  )
}

export function toWorkload(input: WorkloadInput): WorkloadRows {
  const { loads, sums, names } = input

  const loadOf = new Map(loads.map((load) => [load.assigneeId, load]))

  const loggedBy = new Map(sums.map(({ authorId, minutes }) => [authorId, minutes]))

  const people = toPersonIds(loads, sums).map((userId) => ({
    ...toCounts(loadOf.get(userId)),
    userId,
    name: names.get(userId) ?? null,
    loggedMinutes: loggedBy.get(userId) ?? 0,
  }))

  const unassigned = toCounts(loadOf.get(null))

  return { people: people.toSorted(comparePeople), unassigned }
}

function toOffsetOf(timeZone: string, instant: number): number {
  const format = new Intl.DateTimeFormat(DAY_FORMAT_LOCALE, {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  const parts = Object.fromEntries(
    format.formatToParts(instant).map(({ type, value }) => [type, Number(value)]),
  )

  const { year = 0, month = 1, day = 1, hour = 0, minute = 0, second = 0 } = parts

  const wallClock = Date.UTC(year, month - 1, day, hour, minute, second)

  return wallClock - instant
}

export function toDayStart(day: string, timeZone: string): Date {
  const utcMidnight = Date.parse(day)

  const firstGuess = utcMidnight - toOffsetOf(timeZone, utcMidnight)

  return new Date(utcMidnight - toOffsetOf(timeZone, firstGuess))
}
