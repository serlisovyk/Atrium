import type { Sprint } from '@atrium/shared'
import type { FormFieldConfig, FormFieldTextOption } from '@shared/forms'
import type { CompleteSprintFormValues } from '../../types'

export function buildCompleteSprintFields(
  plannedSprints: readonly Sprint[],
): readonly FormFieldConfig<CompleteSprintFormValues>[] {
  const options = plannedSprints
    .toSorted((first, second) => first.number - second.number)
    .map<FormFieldTextOption>(({ id, name }) => ({ value: id, text: name }))

  return [
    {
      name: 'moveTo',
      type: 'select',
      label: 'sprints.fields.moveTo',
      options: [{ value: '', label: 'sprints.options.backlog' }, ...options],
    },
  ]
}
