import type { Task } from '@atrium/shared'
import { NO_SPRINT_VALUE, UNASSIGNED_VALUE } from '../../constants'
import type { EstimateUnits, TaskFormValues } from '../../types'
import { toEstimateAndPointsValues } from '../to-estimate-and-points-values'

export function toTaskFormValues(task: Task, units: EstimateUnits): TaskFormValues {
  const { title, description, statusId, assigneeId, priority, dueDate, sprintId } =
    task

  const { estimate, points } = toEstimateAndPointsValues(task, units)

  return {
    title,
    description,
    statusId,
    assigneeId: assigneeId ?? UNASSIGNED_VALUE,
    priority,
    dueDate: dueDate ?? '',
    estimate,
    points,
    sprintId: sprintId ?? NO_SPRINT_VALUE,
  }
}
