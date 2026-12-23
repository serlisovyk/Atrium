import type { DefaultValues, FieldValues } from 'react-hook-form'
import type { ZodType } from 'zod'
import type { FormFieldConfig } from './form-field.types'
import type { ParsedFormError } from './parsed-form-error.types'

export interface UseFormControllerProps<Values extends FieldValues> {
  schema: ZodType<Values, Values>
  defaultValues: DefaultValues<Values>
  initialValues?: DefaultValues<Values>
  fields: readonly FormFieldConfig<Values>[]
  parseError: (error: unknown) => ParsedFormError
  onSubmit: (values: Values) => Promise<unknown>
  onChange?: (values: Values) => void
  onSuccess?: (values: Values) => unknown
  isResetOnSuccess?: boolean
  isUploadRunning: (key: string) => boolean
}
