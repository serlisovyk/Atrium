import type { ParseKeys } from 'i18next'
import type { DefaultValues, FieldValues } from 'react-hook-form'
import type { ZodType } from 'zod'
import type { FormFieldConfig } from './form-field.types'

export type FormSubmitLabelKey = Extract<ParseKeys, `${string}.submit`>

export interface FormProps<Values extends FieldValues> {
  schema: ZodType<Values, Values>
  defaultValues: DefaultValues<Values>
  initialValues?: DefaultValues<Values>
  fields: readonly FormFieldConfig<Values>[]
  submitLabel: FormSubmitLabelKey
  onSubmit: (values: Values) => Promise<unknown>
  onChange?: (values: Values) => void
  onSuccess?: (values: Values) => unknown
  isResetOnSuccess?: boolean
  isSubmitDisabledUntilDirty?: boolean
}
