import type { TFunction } from 'i18next'
import type { FieldValues } from 'react-hook-form'
import { formatCalendarDate } from '@shared/utils/format-calendar-date'
import type { FormFieldBaseConfig } from '../../types'
import { toComboboxOptions } from '../to-combobox-options'
import { toStringList } from '../to-string-list'
import { toStringValue } from '../to-string-value'

export function toChipValueText<Values extends FieldValues>(
  field: FormFieldBaseConfig<Values>,
  value: unknown,
  t: TFunction,
  locale: string,
) {
  const options = toComboboxOptions(field.options ?? [], t)

  const textOf = (optionValue: string) => {
    return options.find((option) => option.value === optionValue)?.label
  }

  if (field.type === 'multiselect') {
    const texts = toStringList(value).map(textOf).filter(Boolean)

    return texts.length > 0 ? texts.join(', ') : undefined
  }

  const text = toStringValue(value)

  if (text === '') return

  if (field.type === 'select') return textOf(text)
  if (field.type === 'date') return formatCalendarDate(text, locale)

  return text
}
