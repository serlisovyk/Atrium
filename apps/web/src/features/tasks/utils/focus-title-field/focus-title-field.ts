import type { FieldValues } from 'react-hook-form'
import type { FormFieldBaseConfig } from '@shared/forms'

export function focusTitleField<Field extends FormFieldBaseConfig<FieldValues>>(
  fields: readonly Field[],
) {
  return fields.map((field) => {
    if (field.name !== 'title') return field

    return { ...field, autoFocus: true }
  })
}
