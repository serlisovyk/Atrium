import type { Label, Member, Status } from '@atrium/shared'
import type { FormFieldConfig, FormFieldSelectOption } from '@shared/forms'
import type { EstimateUnits, TemplateTaskFormValues } from '../../types'
import { buildCreateTaskFields } from '../build-create-task-fields'
import { buildLabelsField } from '../build-labels-field'
import { buildPointsField } from '../build-points-field'
import { buildSprintField } from '../build-sprint-field'

export function buildNewTaskFields(
  statuses: readonly Status[],
  assignees: readonly Member[],
  labels: readonly Label[],
  sprintOptions: readonly FormFieldSelectOption[] | undefined,
  titleDescribedBy: string | undefined,
  units: EstimateUnits,
): readonly FormFieldConfig<TemplateTaskFormValues>[] {
  const [title, ...properties] = buildCreateTaskFields(statuses, assignees, units)

  const titleField: FormFieldConfig<TemplateTaskFormValues> | undefined = title && {
    ...title,
    placeholder: 'tasks.fields.titlePlaceholder',
    describedBy: titleDescribedBy,
    variant: 'title',
  }

  const descriptionField: FormFieldConfig<TemplateTaskFormValues> = {
    name: 'description',
    type: 'markdown',
    label: 'tasks.fields.description',
  }

  const chips: readonly (FormFieldConfig<TemplateTaskFormValues> | undefined)[] = [
    ...properties,
    sprintOptions && buildPointsField(),
    sprintOptions && buildSprintField(sprintOptions),
    buildLabelsField(labels),
  ]

  return [
    titleField,
    descriptionField,
    ...chips.map((field) => field && { ...field, variant: 'chip' as const }),
  ].filter((field) => field !== undefined)
}
