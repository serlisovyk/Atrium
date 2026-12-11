import type { Task } from '@atrium/shared'
import { NO_POINTS_VALUE, UNASSIGNED_VALUE } from '../../constants'
import type { EstimateUnits, TaskFormValues } from '../../types'
import { formatEstimate } from '../format-estimate'

export function toTaskFormValues(task: Task, units: EstimateUnits): TaskFormValues {
  const {
    title,
    description,
    statusId,
    assigneeId,
    priority,
    dueDate,
    estimateMinutes,
    points,
  } = task

  const pointsValue = points === null ? NO_POINTS_VALUE : String(points)

  return {
    title,
    description,
    statusId,
    assigneeId: assigneeId ?? UNASSIGNED_VALUE,
    priority,
    dueDate: dueDate ?? '',
    estimate: estimateMinutes === null ? '' : formatEstimate(estimateMinutes, units),
    points: pointsValue,
  }
}
