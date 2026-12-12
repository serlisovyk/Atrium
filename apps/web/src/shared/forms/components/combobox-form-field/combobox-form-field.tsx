import { useController, type FieldValues } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ComboboxField } from '@atrium/ui'
import { useTranslateFieldError } from '../../hooks'
import type { ControlledFormFieldProps } from '../../types'
import { toComboboxOptions, toStringValue } from '../../utils'

export function ComboboxFormField<Values extends FieldValues>(
  props: ControlledFormFieldProps<Values>,
) {
  const { field, control, error } = props
  const {
    name,
    label,
    placeholder,
    hint,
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

  return (
    <ComboboxField
      label={t(label)}
      options={toComboboxOptions(options, t)}
      value={toStringValue(value)}
      placeholder={placeholder && t(placeholder)}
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
