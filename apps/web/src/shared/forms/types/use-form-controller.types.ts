import type { DefaultValues, FieldValues, Path } from 'react-hook-form'
import type { ZodType } from 'zod'
import type { ParsedFormError } from './parsed-form-error.types'

export interface UseFormControllerProps<Values extends FieldValues> {
  schema: ZodType<Values, Values>
  defaultValues: DefaultValues<Values>
  fieldNames: readonly Path<Values>[]
  parseError: (error: unknown) => ParsedFormError
  onSubmit: (values: Values) => Promise<unknown>
  onSuccess?: (values: Values) => unknown
}
