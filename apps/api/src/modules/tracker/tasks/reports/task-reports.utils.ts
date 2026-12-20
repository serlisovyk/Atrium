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

function loadOf(
  loads: Map<string | null, TaskAssigneeLoad>,
  assigneeId: string | null,
): TaskAssigneeLoad {
  const load = loads.get(assigneeId) ?? toEmptyLoad(assigneeId)

  loads.set(assigneeId, load)

  return load
}

export function toAssigneeLoads(groups: AssigneeGroups): TaskAssigneeLoad[] {
  const { open, overdue, closed } = groups

  const loads = new Map<string | null, TaskAssigneeLoad>()

  for (const { assigneeId, count, estimateMinutes } of open) {
    const load = loadOf(loads, assigneeId)

    load.openTasks = count
    load.openEstimateMinutes = estimateMinutes
  }

  for (const { assigneeId, count } of overdue) {
    loadOf(loads, assigneeId).overdueTasks = count
  }

  for (const { assigneeId, count } of closed) {
    loadOf(loads, assigneeId).closedTasks = count
  }

  return [...loads.values()]
}
