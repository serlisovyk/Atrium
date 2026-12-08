import type { Task } from '@atrium/shared'
import { UNASSIGNED_VALUE } from '../../constants'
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
  } = task

  return {
    title,
    description,
    statusId,
    assigneeId: assigneeId ?? UNASSIGNED_VALUE,
    priority,
    dueDate: dueDate ?? '',
    estimate: estimateMinutes === null ? '' : formatEstimate(estimateMinutes, units),
  }
}
