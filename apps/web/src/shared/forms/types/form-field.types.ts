import type { ParseKeys } from 'i18next'
import type { ComponentType } from 'react'
import type { FieldValues, Path, PathValue } from 'react-hook-form'
import type { StatusColor } from '@atrium/shared'

export type FormFieldType =
  | 'text'
  | 'email'
  | 'password'
  | 'select'
  | 'combobox'
  | 'date'
  | 'markdown'
  | 'multiselect'
  | 'checkboxGrid'

export type FormFieldVariant = 'title' | 'chip'

export type FormFieldTextKey = Extract<ParseKeys, `${string}.fields.${string}`>

export type FormFieldOptionKey = Extract<
  ParseKeys,
  `${string}.options.${string}` | `roles.${string}`
>

export interface FormFieldOption {
  value: string
  label: FormFieldOptionKey
}

export interface FormFieldTextOption {
  value: string
  text: string
  color?: StatusColor
}

export type FormFieldSelectOption = FormFieldOption | FormFieldTextOption

export type FormFieldHintKey = Extract<ParseKeys, `${string}Hint`>

export type FormFieldHintValues = Record<'min', number>

export interface FormFieldHint {
  key: FormFieldHintKey
  values: FormFieldHintValues
}

export interface FormFieldColumn {
  value: string
  label: FormFieldOptionKey
}

export interface FormFieldVisibleWhen<Values extends FieldValues> {
  name: Path<Values>
  value: string
}

export interface FormFieldHintComponentProps {
  value: string
}

export type FormFieldValue<Values extends FieldValues> = PathValue<
  Values,
  Path<Values>
>

export interface FormFieldSuggestion<Values extends FieldValues> {
  name: Path<Values>
  derive: (value: FormFieldValue<Values>) => FormFieldValue<Values>
}

export interface FormFieldBaseConfig<Values extends FieldValues> {
  name: Path<Values>
  type: FormFieldType
  label: FormFieldTextKey
  placeholder?: FormFieldTextKey
  hint?: FormFieldHint
  hintComponent?: ComponentType<FormFieldHintComponentProps>
  autoComplete?: string
  isDisabled?: boolean
  options?: readonly FormFieldSelectOption[]
  columns?: readonly FormFieldColumn[]
  visibleWhen?: FormFieldVisibleWhen<Values>
  max?: number
  autoFocus?: boolean
  describedBy?: string
  variant?: FormFieldVariant
}

export interface FormFieldConfig<
  Values extends FieldValues,
> extends FormFieldBaseConfig<Values> {
  normalize?: (value: FormFieldValue<Values>) => FormFieldValue<Values>
  suggestFrom?: FormFieldSuggestion<Values>
}
