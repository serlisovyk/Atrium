import type { PropsWithChildren } from 'react'
import type { Control, FieldValues } from 'react-hook-form'
import type { FormFieldVisibleWhen } from './form-field.types'

export interface FormFieldVisibilityProps<
  Values extends FieldValues,
> extends PropsWithChildren {
  condition: FormFieldVisibleWhen<Values>
  control: Control<Values>
}
