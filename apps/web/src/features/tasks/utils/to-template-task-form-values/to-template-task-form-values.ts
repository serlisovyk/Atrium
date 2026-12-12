import type { Label, TaskTemplate } from '@atrium/shared'
import { keepKnownLabelIds } from '@features/labels'
import { UNASSIGNED_VALUE } from '../../constants'
import type { EstimateUnits, TemplateTaskFormValues } from '../../types'
import { toEstimateAndPointsValues } from '../to-estimate-and-points-values'

export function toTemplateTaskFormValues(
  template: TaskTemplate,
  statusId: string,
  units: EstimateUnits,
  labels: readonly Label[],
): TemplateTaskFormValues {
  const { description, labelIds, priority } = template

  const knownLabelIds = keepKnownLabelIds(labelIds, labels)
  const { estimate, points } = toEstimateAndPointsValues(template, units)

  return {
    title: '',
    description,
    statusId,
    assigneeId: UNASSIGNED_VALUE,
    priority,
    dueDate: '',
    estimate,
    points,
    labelIds: knownLabelIds,
  }
}
