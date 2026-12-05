import type { FieldValues } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { PasswordField, TextField } from '@atrium/ui'
import { useTranslateFieldError } from '../hooks'
import type { FormFieldProps } from '../types'

export function FormField<Values extends FieldValues>(
  props: FormFieldProps<Values>,
) {
  const { field, registration, error } = props
  const { type, label, placeholder, hint, autoComplete } = field

  const { t } = useTranslation()

  const translateFieldError = useTranslateFieldError()

  const commonProps = {
    ...registration,
    autoComplete,
    label: t(label),
    placeholder: placeholder && t(placeholder),
    hint: hint && t(hint.key, hint.values),
    error: translateFieldError(error),
  }

  switch (type) {
    case 'password':
      return (
        <PasswordField
          {...commonProps}
          showLabel={t('forms.showPassword')}
          hideLabel={t('forms.hidePassword')}
        />
      )
    default:
      return <TextField {...commonProps} type={type} />
  }
}
