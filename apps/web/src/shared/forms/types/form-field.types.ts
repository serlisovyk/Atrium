import type { ParseKeys } from 'i18next'
import type { FieldValues, Path, PathValue } from 'react-hook-form'

export type FormFieldType =
  'text' | 'email' | 'password' | 'select' | 'date' | 'markdown'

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
}

export type FormFieldSelectOption = FormFieldOption | FormFieldTextOption

export type FormFieldHintKey = Extract<ParseKeys, `${string}Hint`>

export type FormFieldHintValues = Record<'min', number>

export interface FormFieldHint {
  key: FormFieldHintKey
  values: FormFieldHintValues
}

export type FormFieldValue<Values extends FieldValues> = PathValue<
  Values,
  Path<Values>
>

export interface FormFieldSuggestion<Values extends FieldValues> {
  name: Path<Values>
  derive: (value: FormFieldValue<Values>) => FormFieldValue<Values>
}

export interface FormFieldConfig<Values extends FieldValues> {
  name: Path<Values>
  type: FormFieldType
  label: FormFieldTextKey
  placeholder?: FormFieldTextKey
  hint?: FormFieldHint
  autoComplete?: string
  isDisabled?: boolean
  options?: readonly FormFieldSelectOption[]
  normalize?: (value: FormFieldValue<Values>) => FormFieldValue<Values>
  suggestFrom?: FormFieldSuggestion<Values>
}
