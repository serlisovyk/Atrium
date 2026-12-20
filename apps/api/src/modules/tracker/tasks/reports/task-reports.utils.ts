import type { AssigneeGroups, TaskAssigneeLoad } from '../tasks.types'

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

  for (const { assigneeId, count, estimateMinutes } of open) {
    const load = loadOf(assigneeId)

    load.openTasks = count
    load.openEstimateMinutes = estimateMinutes
  }

  for (const { assigneeId, count } of overdue) {
    loadOf(assigneeId).overdueTasks = count
  }

  for (const { assigneeId, count } of closed) {
    loadOf(assigneeId).closedTasks = count
  }

  return [...loads.values()]
}
