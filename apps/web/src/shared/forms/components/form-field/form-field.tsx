import type { FieldValues } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { PasswordField, SelectField, TextField } from '@atrium/ui'
import { useTranslateFieldError } from '../../hooks'
import { ComboboxFormField } from '../combobox-form-field'
import { CheckboxGridFormField } from '../checkbox-grid-form-field'
import { DateFormField } from '../date-form-field'
import { FormFieldWatchedHint } from '../form-field-watched-hint'
import { MarkdownField } from '../markdown-field'
import { MultiSelectFormField } from '../multi-select-form-field'
import type { FormFieldProps } from '../../types'

export function FormField<Values extends FieldValues>(
  props: FormFieldProps<Values>,
) {
  const { field, registration, control, error } = props
  const {
    type,
    label,
    placeholder,
    hint,
    hintComponent,
    autoComplete,
    autoFocus = false,
    describedBy,
    variant,
    isDisabled = false,
    options = [],
  } = field

  const { t } = useTranslation()

  const translateFieldError = useTranslateFieldError()

  const commonProps = {
    ...registration,
    autoComplete,
    disabled: isDisabled,
    'aria-describedby': describedBy,
    'data-autofocus': autoFocus || undefined,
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
          hint={
            hintComponent ? (
              <FormFieldWatchedHint
                control={control}
                name={field.name}
                component={hintComponent}
              />
            ) : (
              commonProps.hint
            )
          }
          error={commonProps.error}
          disabled={isDisabled}
          aria-describedby={describedBy}
          data-autofocus={commonProps['data-autofocus']}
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
          isAutoFocus={autoFocus}
          describedBy={describedBy}
        />
      )
    case 'combobox':
      return <ComboboxFormField field={field} control={control} error={error} />
    case 'date':
      return <DateFormField field={field} control={control} error={error} />
    case 'multiselect':
      return <MultiSelectFormField field={field} control={control} error={error} />
    case 'checkboxGrid':
      return <CheckboxGridFormField {...props} />
    case 'password':
      return (
        <PasswordField
          {...commonProps}
          showLabel={t('forms.showPassword')}
          hideLabel={t('forms.hidePassword')}
        />
      )
    default:
      return (
        <TextField
          {...commonProps}
          type={type}
          variant={variant === 'title' ? variant : undefined}
        />
      )
  }
}
