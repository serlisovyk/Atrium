import type { PropsWithChildren } from 'react'
import type { Control, FieldValues } from 'react-hook-form'
import type { FormFieldConfig } from './form-field.types'

export interface FormFieldChipProps<
  Values extends FieldValues,
> extends PropsWithChildren {
  field: FormFieldConfig<Values>
  control: Control<Values>
  hasError: boolean
}
