import type { FieldValues } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { PasswordField, SelectField, TextField } from '@atrium/ui'
import { useTranslateFieldError } from '../../hooks'
import { MarkdownField } from '../markdown-field'
import type { FormFieldProps } from '../../types'

export function FormField<Values extends FieldValues>(
  props: FormFieldProps<Values>,
) {
  const { field, registration, error } = props
  const {
    type,
    label,
    placeholder,
    hint,
    autoComplete,
    isDisabled = false,
    options = [],
  } = field

  const { t } = useTranslation()

  const translateFieldError = useTranslateFieldError()

  const commonProps = {
    ...registration,
    autoComplete,
    disabled: isDisabled,
    label: t(label),
    placeholder: placeholder && t(placeholder),
    hint: hint && t(hint.key, hint.values),
    error: translateFieldError(error),
  }

  switch (type) {
    case 'select':
      return (
        <SelectField
          {...registration}
          label={commonProps.label}
          hint={commonProps.hint}
          error={commonProps.error}
          disabled={isDisabled}
          options={options.map((option) => ({
            value: option.value,
            label: 'text' in option ? option.text : t(option.label),
          }))}
        />
      )
    case 'markdown':
      return (
        <MarkdownField
          registration={registration}
          label={commonProps.label}
          hint={commonProps.hint}
          error={commonProps.error}
          isDisabled={isDisabled}
        />
      )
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
