import type { TFunction } from 'i18next'
import type { FormFieldSelectOption } from '../../types'

export function toComboboxOptions(
  options: readonly FormFieldSelectOption[],
  t: TFunction,
) {
  return options.map((option) => ({
    value: option.value,
    label: 'text' in option ? option.text : t(option.label),
  }))
}
