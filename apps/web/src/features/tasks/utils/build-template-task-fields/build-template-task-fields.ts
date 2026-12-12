import type { Label, Member, Status } from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'
import type { EstimateUnits, TemplateTaskFormValues } from '../../types'
import { buildCreateTaskFields } from '../build-create-task-fields'
import { buildLabelsField } from '../build-labels-field'
import { buildPointsField } from '../build-points-field'

export function buildTemplateTaskFields(
  statuses: readonly Status[],
  assignees: readonly Member[],
  labels: readonly Label[],
  hasPoints: boolean,
  titleDescribedBy: string | undefined,
  units: EstimateUnits,
): readonly FormFieldConfig<TemplateTaskFormValues>[] {
  const [title, ...properties] = buildCreateTaskFields(statuses, assignees, units)

  const fields: readonly (FormFieldConfig<TemplateTaskFormValues> | undefined)[] = [
    title && { ...title, describedBy: titleDescribedBy },
    { name: 'description', type: 'markdown', label: 'tasks.fields.description' },
    ...properties,
    hasPoints ? buildPointsField() : undefined,
    buildLabelsField(labels),
  ]

  return fields.filter((field) => field !== undefined)
}
