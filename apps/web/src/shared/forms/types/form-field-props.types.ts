import type { FieldValues, UseFormRegisterReturn } from 'react-hook-form'
import type { FormFieldConfig } from './form-field.types'

export interface FormFieldProps<Values extends FieldValues> {
  field: FormFieldConfig<Values>
  registration: UseFormRegisterReturn
  error: string | undefined
}
