import {
  SPRINT_STATE,
  TASK_EVENT_TYPE,
  type TimeReport,
  type TimeReportPerson,
  type TimeReportTask,
} from '@atrium/shared'
import type { UserSummary } from '@modules/identity/users'
import type { SprintRow } from '@modules/tracker/sprints'
import type { ChartEvent } from '@modules/tracker/sprints/charts'
import { toTaskKey, type TaskReportRow } from '@modules/tracker/tasks'
import type { TimeEntryAuthorSum } from '@modules/tracker/time-entries'
import { toDateOnly, toDayOf, toValueOn } from '@shared/utils'
import { SUM_KEY_SEPARATOR } from './time-report.constants'
import type {
  ParentLink,
  ReportDays,
  ReportViewer,
  SprintMove,
  SprintRowsInput,
  SprintSumsInput,
  SprintTimeline,
  TimeReportInput,
} from './time-report.types'

export function toSprintTimeline(
  task: Pick<TaskReportRow, 'sprintId'>,
  events: readonly ChartEvent[],
): SprintTimeline {
  const moves = events.flatMap(({ change, day, isCompletionMove }) => {
    if (change.type !== TASK_EVENT_TYPE.SPRINT_CHANGED) return []

    return [{ day, isCompletionMove, change }]
  })

  const [first] = moves

  const initial = first ? first.change.before.sprintId : task.sprintId

  const steps: SprintMove[] = moves
    .filter(({ isCompletionMove }) => !isCompletionMove)
    .map(({ day, change }) => ({ day, sprintId: change.after.sprintId }))

  return { initial, steps }
}

export function toSprintTimelines(
  tasks: readonly Pick<TaskReportRow, 'id' | 'sprintId'>[],
  events: readonly ChartEvent[],
): Map<string, SprintTimeline> {
  const eventsOfTask = Map.groupBy(events, ({ taskId }) => taskId)

  const timelines = new Map<string, SprintTimeline>()

  for (const task of tasks) {
    const taskEvents = eventsOfTask.get(task.id) ?? []

    timelines.set(task.id, toSprintTimeline(task, taskEvents))
  }

  return timelines
}

function toSprintIdOn(timeline: SprintTimeline, day: string): string | null {
  return toValueOn(timeline.initial, timeline.steps, day, ({ sprintId }) => sprintId)
}

export function toSprintPeriod(
  sprint: SprintRow,
  now: Date,
  timeZone: string,
): ReportDays {
  const toDay = toDayOf(timeZone)

  const today = toDay(now)

  const from = toDateOnly(sprint.startDate) ?? today

  const isCompleted = sprint.state === SPRINT_STATE.COMPLETED

  const lastDay = isCompleted ? toDay(sprint.updatedAt) : today

  const plannedTo = toDateOnly(sprint.endDate) ?? lastDay

  const to = plannedTo < from ? from : plannedTo

  return { from, to }
}

export function toParentMap(links: readonly ParentLink[]): Map<string, string> {
  const parentOf = new Map<string, string>()

  for (const { id, parentId } of links) {
    if (parentId) parentOf.set(id, parentId)
  }

  return parentOf
}

export function toTopTaskId(
  taskId: string,
  parentOf: ReadonlyMap<string, string>,
): string {
  return parentOf.get(taskId) ?? taskId
}

export function toRolledSums(
  sums: readonly TimeEntryAuthorSum[],
  parentOf: ReadonlyMap<string, string>,
): TimeEntryAuthorSum[] {
  const rolled = new Map<string, TimeEntryAuthorSum>()

  for (const { taskId, authorId, minutes } of sums) {
    const topId = toTopTaskId(taskId, parentOf)

    const key = [topId, authorId].join(SUM_KEY_SEPARATOR)

    const stored = rolled.get(key)

    rolled.set(key, {
      taskId: topId,
      authorId,
      minutes: (stored?.minutes ?? 0) + minutes,
    })
  }

  return [...rolled.values()]
}

export function toSprintSums(input: SprintSumsInput): TimeEntryAuthorSum[] {
  const { entries, parentOf, timelines, sprintId } = input

  const counted = entries.filter(({ taskId, date }) => {
    const timeline = timelines.get(toTopTaskId(taskId, parentOf))

    if (!timeline) return false

    return toSprintIdOn(timeline, toDateOnly(date)) === sprintId
  })

  return toRolledSums(counted, parentOf)
}

export function toSprintRows(input: SprintRowsInput): TaskReportRow[] {
  const { tasks, sums, timelines, sprintId, lastDay } = input

  const timedIds = new Set(sums.map(({ taskId }) => taskId))

  return tasks.filter(({ id }) => {
    if (timedIds.has(id)) return true

    const timeline = timelines.get(id)

    return timeline !== undefined && toSprintIdOn(timeline, lastDay) === sprintId
  })
}

export function toTimeReportTasks(
  tasks: readonly TaskReportRow[],
  sums: readonly TimeEntryAuthorSum[],
  projectKey: string,
): TimeReportTask[] {
  const spentByTask = new Map<string, number>()

  for (const { taskId, minutes } of sums) {
    spentByTask.set(taskId, (spentByTask.get(taskId) ?? 0) + minutes)
  }

  return tasks
    .toSorted((first, second) => first.number - second.number)
    .map(({ id, number, title, estimateMinutes }) => {
      const spentMinutes = spentByTask.get(id) ?? 0

      const differenceMinutes =
        estimateMinutes === null ? null : spentMinutes - estimateMinutes

      return {
        key: toTaskKey(projectKey, number),
        number,
        title,
        estimateMinutes,
        spentMinutes,
        differenceMinutes,
      }
    })
}

export function toTimeReportPeople(
  sums: readonly TimeEntryAuthorSum[],
  accounts: ReadonlyMap<string, UserSummary>,
  viewer: ReportViewer,
): TimeReportPerson[] {
  const spentByAuthor = new Map<string, number>()

  const tasksByAuthor = new Map<string, Set<string>>()

  for (const { taskId, authorId, minutes } of sums) {
    spentByAuthor.set(authorId, (spentByAuthor.get(authorId) ?? 0) + minutes)

    const taskIds = tasksByAuthor.get(authorId) ?? new Set<string>()

    tasksByAuthor.set(authorId, taskIds.add(taskId))
  }

  const people = [...spentByAuthor]
    .filter(([userId]) => viewer.canSeeAll || userId === viewer.userId)
    .map(([userId, spentMinutes]) => ({
      userId,
      name: accounts.get(userId)?.name ?? null,
      avatarUrl: accounts.get(userId)?.avatarUrl ?? null,
      spentMinutes,
      taskCount: tasksByAuthor.get(userId)?.size ?? 0,
    }))

  return people.toSorted((first, second) => second.spentMinutes - first.spentMinutes)
}

export function toTimeReport(input: TimeReportInput): TimeReport {
  const { period, sprint, projectKey, tasks, sums, accounts, viewer } = input

  const rows = toTimeReportTasks(tasks, sums, projectKey)

  const people = toTimeReportPeople(sums, accounts, viewer)

  const spentMinutes = sums.reduce((total, { minutes }) => total + minutes, 0)

  const estimateMinutes = rows.reduce(
    (total, { estimateMinutes: estimate }) => total + (estimate ?? 0),
    0,
  )

  return { period, sprint, spentMinutes, estimateMinutes, tasks: rows, people }
}
