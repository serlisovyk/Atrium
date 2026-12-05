import type { ParseKeys } from 'i18next'
import type { FieldValues, Path } from 'react-hook-form'

export type FormFieldType = 'text' | 'email' | 'password'

export type FormFieldTextKey = Extract<ParseKeys, `${string}.fields.${string}`>

export type FormFieldHintKey = Extract<ParseKeys, `${string}Hint`>

export type FormFieldHintValues = Record<'min', number>

export interface FormFieldHint {
  key: FormFieldHintKey
  values: FormFieldHintValues
}

export interface FormFieldConfig<Values extends FieldValues> {
  name: Path<Values>
  type: FormFieldType
  label: FormFieldTextKey
  placeholder?: FormFieldTextKey
  hint?: FormFieldHint
  autoComplete?: string
}
