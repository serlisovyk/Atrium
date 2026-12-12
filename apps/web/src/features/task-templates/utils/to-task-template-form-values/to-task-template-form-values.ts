import type { Label, TaskTemplate } from '@atrium/shared'
import { keepKnownLabelIds } from '@features/labels'
import { toEstimateAndPointsValues, type EstimateUnits } from '@features/tasks'
import type { TaskTemplateFormValues } from '../../types'

export function toTaskTemplateFormValues(
  template: TaskTemplate,
  units: EstimateUnits,
  labels: readonly Label[],
): TaskTemplateFormValues {
  const { name, titlePrefix, description, labelIds, priority } = template

  const knownLabelIds = keepKnownLabelIds(labelIds, labels)
  const { estimate, points } = toEstimateAndPointsValues(template, units)

  return {
    name,
    titlePrefix,
    description,
    labelIds: knownLabelIds,
    priority,
    estimate,
    points,
  }
}
