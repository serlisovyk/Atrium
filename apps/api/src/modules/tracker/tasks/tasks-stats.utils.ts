import type { AssigneeGroups, TaskAssigneeLoad } from './tasks.types'

function toEmptyLoad(assigneeId: string | null): TaskAssigneeLoad {
  return {
    assigneeId,
    openTasks: 0,
    openEstimateMinutes: 0,
    overdueTasks: 0,
    closedTasks: 0,
  }
}

export function toAssigneeLoads(groups: AssigneeGroups): TaskAssigneeLoad[] {
  const { open, overdue, closed } = groups

  const loads = new Map<string | null, TaskAssigneeLoad>()

  function loadOf(assigneeId: string | null): TaskAssigneeLoad {
    const load = loads.get(assigneeId) ?? toEmptyLoad(assigneeId)

    loads.set(assigneeId, load)

    return load
  }

  for (const { assigneeId, _count, _sum } of open) {
    const load = loadOf(assigneeId)

    load.openTasks = _count._all
    load.openEstimateMinutes = _sum.estimateMinutes ?? 0
  }

  for (const { assigneeId, _count } of overdue) {
    loadOf(assigneeId).overdueTasks = _count._all
  }

  for (const { assigneeId, _count } of closed) {
    loadOf(assigneeId).closedTasks = _count._all
  }

  return [...loads.values()]
}
