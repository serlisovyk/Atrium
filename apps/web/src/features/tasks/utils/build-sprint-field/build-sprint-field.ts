import type { FormFieldBaseConfig, FormFieldSelectOption } from '@shared/forms'
import type { SprintFieldValues } from '../../types'

export function buildSprintField(
  sprintOptions: readonly FormFieldSelectOption[],
): FormFieldBaseConfig<SprintFieldValues> {
  return {
    name: 'sprintId',
    type: 'select',
    label: 'tasks.fields.sprint',
    options: sprintOptions,
  }
}
