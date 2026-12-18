import { VALUE_SEPARATOR, type Task, type TaskWithWatch } from '@atrium/shared'
import { AUTH_RESPONSE } from '@features/auth/testing'

const PAGE_SIZE = 50

const BOARD_CLOSED_DAYS = 14

const MS_PER_DAY = 24 * 60 * 60 * 1000

export type TaskWatch = Pick<TaskWithWatch, 'isWatching' | 'watcherCount'>

const NOT_WATCHED = (): TaskWatch => ({ isWatching: false, watcherCount: 0 })

function listOf(params: URLSearchParams, name: string) {
  const value = params.get(name)

  if (value === null) return []

  return value.split(VALUE_SEPARATOR)
}

function matchesAssignee(task: Task, assignees: readonly string[]) {
  if (assignees.length === 0) return true

  return assignees.some((assignee) => {
    if (assignee === 'none') return task.assigneeId === null

    if (assignee === 'me') return task.assigneeId === AUTH_RESPONSE.user.id

    return task.assigneeId === assignee
  })
}

function matchesSprint(task: Task, sprints: readonly string[]) {
  if (sprints.length === 0) return true

  return sprints.some((sprint) => {
    if (sprint === 'none') return task.sprintId === null

    return task.sprintId === sprint
  })
}

function matchesSearch(task: Task, search: string | null) {
  if (search === null) return true

  const term = search.toLowerCase()

  const isTitle = task.title.toLowerCase().includes(term)
  const isKey = task.key.toLowerCase() === term
  const isNumber = String(task.number) === term

  return isTitle || isKey || isNumber
}

export function filterTasks(
  tasks: readonly Task[],
  params: URLSearchParams,
  isSaved: (task: Task) => boolean,
  getWatch: (task: Task) => TaskWatch = NOT_WATCHED,
) {
  const statusIds = listOf(params, 'statusId')
  const priorities = listOf(params, 'priority')
  const labelIds = listOf(params, 'labelId')
  const assignees = listOf(params, 'assignee')
  const sprints = listOf(params, 'sprint')

  const matching = tasks.filter((task) => {
    const hasStatus = statusIds.length === 0 || statusIds.includes(task.statusId)
    const hasPriority = priorities.length === 0 || priorities.includes(task.priority)
    const hasLabel =
      labelIds.length === 0 || labelIds.some((id) => task.labelIds.includes(id))

    return (
      hasStatus &&
      hasPriority &&
      hasLabel &&
      matchesAssignee(task, assignees) &&
      matchesSprint(task, sprints) &&
      matchesSearch(task, params.get('search'))
    )
  })

  const page = Number(params.get('page'))

  const withFlag = (list: readonly Task[]) =>
    list.map((task) => ({
      ...task,
      isSaved: isSaved(task),
      ...getWatch(task),
    }))

  if (!page) return { tasks: withFlag(matching), total: matching.length }

  const pageSize = Number(params.get('pageSize') ?? PAGE_SIZE)
  const start = (page - 1) * pageSize

  return {
    tasks: withFlag(matching.slice(start, start + pageSize)),
    total: matching.length,
  }
}

export function filterBoardTasks(
  tasks: readonly Task[],
  params: URLSearchParams,
  activeSprintId: string | null,
) {
  const closedSince = Date.now() - BOARD_CLOSED_DAYS * MS_PER_DAY

  const onBoard = tasks.filter(({ closedAt }) => {
    return closedAt === null || Date.parse(closedAt) >= closedSince
  })

  const sprints = listOf(params, 'sprint')

  if (sprints.includes('all')) return onBoard

  if (sprints.length > 0) {
    return onBoard.filter((task) => matchesSprint(task, sprints))
  }

  if (activeSprintId === null) return onBoard

  return onBoard.filter(({ sprintId }) => sprintId === activeSprintId)
}
