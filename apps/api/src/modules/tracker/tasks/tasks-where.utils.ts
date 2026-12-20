import {
  SORT_DIRECTION,
  SPRINT_STATE,
  TASK_ASSIGNEE_FILTER,
  TASK_DEADLINE_FILTER,
  TASK_NUMBER_MAX,
  TASK_SORT,
  TASK_SPRINT_FILTER,
  type SortDirection,
  type TaskDeadlineFilter,
  type TaskSort,
  type TasksQuery,
} from '@atrium/shared'
import type { Prisma } from '@common/prisma'
import {
  DAYS_PER_WEEK,
  MONDAY_OFFSET_OF_SUNDAY,
  MS_PER_DAY,
  SUNDAY,
} from '@shared/constants'
import { escapeLikeText } from '@shared/utils'
import {
  NO_OLDER_THAN,
  NO_PAGINATION,
  NUMBER_PATTERN,
  TASK_ORDER,
  TASK_TIE_BREAK,
} from './tasks.constants'
import type {
  FeedCursor,
  OlderThanWhere,
  TaskListScope,
  TaskPagination,
  WeekRange,
} from './tasks.types'
import { ACTIVE_TASK } from './active'

export function weekOf(today: string): WeekRange {
  const day = new Date(today)

  const daysSinceMonday =
    day.getUTCDay() === SUNDAY ? MONDAY_OFFSET_OF_SUNDAY : day.getUTCDay() - 1

  const start = new Date(day.getTime() - daysSinceMonday * MS_PER_DAY)

  const end = new Date(start.getTime() + (DAYS_PER_WEEK - 1) * MS_PER_DAY)

  return { start, end }
}

export function toPagination(
  page: number | undefined,
  pageSize: number,
): TaskPagination {
  if (page === undefined) return NO_PAGINATION

  const skip = (page - 1) * pageSize

  return { skip, take: pageSize }
}

export function parseTaskNumber(search: string, projectKey: string): number | null {
  const prefix = `${projectKey}-`.toLowerCase()

  const text = search.trim().toLowerCase()

  const digits = text.startsWith(prefix) ? text.slice(prefix.length) : text

  if (!NUMBER_PATTERN.test(digits)) return null

  const number = Number(digits)

  if (number < 1 || number > TASK_NUMBER_MAX) return null

  return number
}

export function toTaskListOrder(
  sort?: TaskSort,
  direction: SortDirection = SORT_DIRECTION.ASC,
): Prisma.TaskOrderByWithRelationInput[] {
  switch (sort) {
    case TASK_SORT.NUMBER:
      return [{ number: direction }]
    case TASK_SORT.STATUS:
      return [{ status: { rank: direction } }, TASK_TIE_BREAK]
    case TASK_SORT.DUE_DATE:
      return [{ dueDate: { sort: direction, nulls: 'last' } }, TASK_TIE_BREAK]
    case TASK_SORT.ESTIMATE:
      return [
        { estimateMinutes: { sort: direction, nulls: 'last' } },
        TASK_TIE_BREAK,
      ]
    case TASK_SORT.TITLE:
      return [{ title: direction }, TASK_TIE_BREAK]
    case TASK_SORT.PRIORITY:
      return [{ priority: direction }, TASK_TIE_BREAK]
    case TASK_SORT.CREATED_AT:
      return [{ createdAt: direction }, TASK_TIE_BREAK]
    case TASK_SORT.UPDATED_AT:
      return [{ updatedAt: direction }, TASK_TIE_BREAK]
    default:
      return [...TASK_ORDER]
  }
}

function toAssigneeWhere(
  values: readonly string[],
  userId: string,
): Prisma.TaskWhereInput {
  const ids = values
    .filter((value) => value !== TASK_ASSIGNEE_FILTER.NONE)
    .map((value) => (value === TASK_ASSIGNEE_FILTER.ME ? userId : value))

  const parts: Prisma.TaskWhereInput[] = []

  if (ids.length > 0) parts.push({ assigneeId: { in: [...new Set(ids)] } })

  if (values.includes(TASK_ASSIGNEE_FILTER.NONE)) parts.push({ assigneeId: null })

  return { OR: parts }
}

export function toOverdueWhere(today: string): Prisma.TaskWhereInput {
  return { dueDate: { lt: new Date(today) }, closedAt: null }
}

function toDeadlinePart(
  deadline: TaskDeadlineFilter,
  today: string | undefined,
): Prisma.TaskWhereInput | null {
  switch (deadline) {
    case TASK_DEADLINE_FILTER.OVERDUE:
      if (today === undefined) return null

      return toOverdueWhere(today)
    case TASK_DEADLINE_FILTER.THIS_WEEK: {
      if (today === undefined) return null

      const { start, end } = weekOf(today)

      return { dueDate: { gte: start, lte: end } }
    }
    case TASK_DEADLINE_FILTER.NONE:
      return { dueDate: null }
    default:
      return null
  }
}

function toDeadlineWhere(
  deadline: readonly TaskDeadlineFilter[],
  today: string | undefined,
): Prisma.TaskWhereInput {
  return {
    OR: deadline
      .map((value) => toDeadlinePart(value, today))
      .filter((part) => part !== null),
  }
}

function toSearchWhere(search: string, key: string): Prisma.TaskWhereInput {
  const number = parseTaskNumber(search, key)

  const byTitle: Prisma.TaskWhereInput = {
    title: {
      contains: escapeLikeText(search),
      mode: 'insensitive',
    },
  }

  if (number === null) return { OR: [byTitle] }

  return { OR: [byTitle, { number }] }
}

export function toSprintWhere(
  values: readonly string[] | undefined,
): Prisma.TaskWhereInput | null {
  if (!values?.length || values.includes(TASK_SPRINT_FILTER.ALL)) return null

  const keywords: readonly string[] = Object.values(TASK_SPRINT_FILTER)

  const ids = values.filter((value) => !keywords.includes(value))

  const parts: Prisma.TaskWhereInput[] = []

  if (ids.length > 0) parts.push({ sprintId: { in: ids } })

  if (values.includes(TASK_SPRINT_FILTER.NONE)) parts.push({ sprintId: null })

  if (values.includes(TASK_SPRINT_FILTER.ACTIVE)) {
    parts.push({ sprint: { state: SPRINT_STATE.ACTIVE } })
  }

  return { OR: parts }
}

export function toTaskListWhere(
  scope: TaskListScope,
  query: TasksQuery,
): Prisma.TaskWhereInput {
  const { projectId, key, userId } = scope

  const {
    statusId,
    category,
    assignee,
    labelId,
    sprint,
    priority,
    deadline,
    today,
    search,
  } = query

  const filters: Prisma.TaskWhereInput[] = []

  if (statusId?.length) filters.push({ statusId: { in: statusId } })

  if (category?.length) filters.push({ status: { category: { in: category } } })

  if (assignee?.length) filters.push(toAssigneeWhere(assignee, userId))

  if (labelId?.length) {
    filters.push({ labels: { some: { labelId: { in: labelId } } } })
  }

  const sprintWhere = toSprintWhere(sprint)

  if (sprintWhere) filters.push(sprintWhere)

  if (priority?.length) filters.push({ priority: { in: priority } })

  if (deadline?.length) {
    filters.push(toDeadlineWhere(deadline, today))
  }

  if (search !== undefined) filters.push(toSearchWhere(search, key))

  if (filters.length === 0) return { projectId, ...ACTIVE_TASK }

  return { projectId, ...ACTIVE_TASK, AND: filters }
}

export function toOlderThan(cursor: FeedCursor | undefined): OlderThanWhere {
  if (!cursor) return NO_OLDER_THAN

  const { createdAt, id } = cursor

  return {
    OR: [
      { createdAt: { lt: createdAt } },
      { createdAt: { equals: createdAt }, id: { lt: id } },
    ],
  }
}

export function toSprintTasksWhere(
  projectId: string,
  sprintId: string,
  taskIds: readonly string[],
): Prisma.TaskWhereInput {
  return {
    projectId,
    parentId: null,
    ...ACTIVE_TASK,
    OR: [{ sprintId }, { id: { in: [...taskIds] } }],
  }
}

export function toOpenOrClosedSinceWhere(closedSince: Date): Prisma.TaskWhereInput {
  return { OR: [{ closedAt: null }, { closedAt: { gte: closedSince } }] }
}
