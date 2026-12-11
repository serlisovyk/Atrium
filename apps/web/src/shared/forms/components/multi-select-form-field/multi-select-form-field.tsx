import { useController, type FieldValues } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { MultiSelectField } from '@atrium/ui'
import { useTranslateFieldError } from '../../hooks'
import type { MultiSelectFormFieldProps } from '../../types'
import { toMultiSelectOptions, toStringList } from '../../utils'

export function MultiSelectFormField<Values extends FieldValues>(
  props: MultiSelectFormFieldProps<Values>,
) {
  const { field, control, error } = props
  const {
    name,
    label,
    placeholder,
    hint,
    max,
    autoFocus = false,
    describedBy,
    isDisabled = false,
    options = [],
  } = field

  const { t } = useTranslation()

  const translateFieldError = useTranslateFieldError()

  const {
    field: { value, onChange, onBlur, ref },
  } = useController({ control, name })

  const limitText =
    max === undefined ? undefined : t('forms.multiSelect.limit', { max })

  return (
    <MultiSelectField
      label={t(label)}
      options={toMultiSelectOptions(options, t)}
      value={toStringList(value)}
      max={max}
      limitText={limitText}
      placeholder={placeholder && t(placeholder)}
      emptyText={t('forms.multiSelect.empty')}
      removeText={(text) => t('forms.multiSelect.remove', { name: text })}
      hint={hint && t(hint.key, hint.values)}
      error={translateFieldError(error)}
      disabled={isDisabled}
      isAutoFocus={autoFocus}
      describedBy={describedBy}
      inputRef={ref}
      onChange={onChange}
      onBlur={onBlur}
    />
  )
}
