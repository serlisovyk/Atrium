import type { TFunction } from 'i18next'
import { LabelChip } from '@atrium/ui'
import type { FormFieldSelectOption } from '../../types'

export function toMultiSelectOptions(
  options: readonly FormFieldSelectOption[],
  t: TFunction,
) {
  return options.map((option) => {
    if (!('text' in option)) {
      return { value: option.value, text: t(option.label) }
    }

    const { value, text, color } = option

    return {
      value,
      text,
      content: color && <LabelChip name={text} color={color} />,
    }
  })
}
