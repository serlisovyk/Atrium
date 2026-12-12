import type { Control, FieldValues } from 'react-hook-form'
import type { FormFieldConfig } from './form-field.types'

export interface ControlledFormFieldProps<Values extends FieldValues> {
  field: FormFieldConfig<Values>
  control: Control<Values>
  error: string | undefined
}
