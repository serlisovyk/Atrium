import { useController, type FieldValues } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { DateField } from '@atrium/ui'
import { useDateFieldLabels, useTranslateFieldError } from '../../hooks'
import type { ControlledFormFieldProps } from '../../types'
import { toStringValue } from '../../utils'

export function DateFormField<Values extends FieldValues>(
  props: ControlledFormFieldProps<Values>,
) {
  const { field, control, error } = props
  const {
    name,
    label,
    hint,
    autoFocus = false,
    describedBy,
    isDisabled = false,
  } = field

  const { t } = useTranslation()

  const translateFieldError = useTranslateFieldError()

  const { locale, labels, placeholder } = useDateFieldLabels()

  const {
    field: { value, onChange, onBlur, ref },
  } = useController({ control, name })

  return (
    <DateField
      label={t(label)}
      value={toStringValue(value)}
      locale={locale}
      labels={labels}
      placeholder={placeholder}
      hint={hint && t(hint.key, hint.values)}
      error={translateFieldError(error)}
      disabled={isDisabled}
      isAutoFocus={autoFocus}
      describedBy={describedBy}
      buttonRef={ref}
      onChange={onChange}
      onBlur={onBlur}
    />
  )
}
