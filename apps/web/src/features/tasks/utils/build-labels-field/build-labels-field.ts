import { TASK_LABELS_MAX, type Label } from '@atrium/shared'
import type { FormFieldBaseConfig } from '@shared/forms'
import { toLabelOptions } from '@features/labels'
import type { LabelsFieldValues } from '../../types'

export function buildLabelsField(
  labels: readonly Label[],
): FormFieldBaseConfig<LabelsFieldValues> {
  return {
    name: 'labelIds',
    type: 'multiselect',
    label: 'tasks.fields.labels',
    placeholder: 'tasks.fields.labelsPlaceholder',
    max: TASK_LABELS_MAX,
    options: toLabelOptions(labels),
  }
}
