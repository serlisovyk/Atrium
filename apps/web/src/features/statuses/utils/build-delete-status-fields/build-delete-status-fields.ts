import type { Status } from '@atrium/shared'
import type { FormFieldConfig, FormFieldTextOption } from '@shared/forms'
import type { DeleteStatusFormValues } from '../../types'

export function buildDeleteStatusFields(
  targets: readonly Status[],
): readonly FormFieldConfig<DeleteStatusFormValues>[] {
  const options = targets.map<FormFieldTextOption>(({ id, name }) => ({
    value: id,
    text: name,
  }))

  return [
    {
      name: 'moveTo',
      type: 'select',
      label: 'statuses.fields.moveTo',
      options,
    },
  ]
}
