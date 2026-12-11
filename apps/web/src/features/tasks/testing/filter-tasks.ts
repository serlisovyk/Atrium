import type { Task } from '@atrium/shared'
import { AUTH_RESPONSE } from '@features/auth/testing'

const VALUE_SEPARATOR = ','

const PAGE_SIZE = 50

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

function matchesSearch(task: Task, search: string | null) {
  if (search === null) return true

  const term = search.toLowerCase()

  const isTitle = task.title.toLowerCase().includes(term)
  const isKey = task.key.toLowerCase() === term
  const isNumber = String(task.number) === term

  return isTitle || isKey || isNumber
}

export function filterTasks(tasks: readonly Task[], params: URLSearchParams) {
  const statusIds = listOf(params, 'statusId')
  const priorities = listOf(params, 'priority')
  const labelIds = listOf(params, 'labelId')
  const assignees = listOf(params, 'assignee')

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
      matchesSearch(task, params.get('search'))
    )
  })

  const page = Number(params.get('page'))

  if (!page) return { tasks: matching, total: matching.length }

  const pageSize = Number(params.get('pageSize') ?? PAGE_SIZE)
  const start = (page - 1) * pageSize

  return {
    tasks: matching.slice(start, start + pageSize),
    total: matching.length,
  }
}
