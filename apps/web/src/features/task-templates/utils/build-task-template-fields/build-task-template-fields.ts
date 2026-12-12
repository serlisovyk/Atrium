import type { Label } from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'
import {
  TASK_PRIORITY_OPTIONS,
  buildEstimateField,
  buildLabelsField,
  buildPointsField,
} from '@features/tasks'
import type { EstimateUnits } from '@features/tasks'
import type { TaskTemplateFormValues } from '../../types'

export function buildTaskTemplateFields(
  labels: readonly Label[],
  hasPoints: boolean,
  units: EstimateUnits,
): readonly FormFieldConfig<TaskTemplateFormValues>[] {
  const fields: readonly (FormFieldConfig<TaskTemplateFormValues> | undefined)[] = [
    {
      name: 'name',
      type: 'text',
      label: 'taskTemplates.fields.name',
      autoComplete: 'off',
    },
    {
      name: 'titlePrefix',
      type: 'text',
      label: 'taskTemplates.fields.titlePrefix',
      autoComplete: 'off',
    },
    { name: 'description', type: 'markdown', label: 'tasks.fields.description' },
    buildLabelsField(labels),
    {
      name: 'priority',
      type: 'select',
      label: 'tasks.fields.priority',
      options: TASK_PRIORITY_OPTIONS,
    },
    buildEstimateField(units),
    hasPoints ? buildPointsField() : undefined,
  ]

  return fields.filter((field) => field !== undefined)
}
