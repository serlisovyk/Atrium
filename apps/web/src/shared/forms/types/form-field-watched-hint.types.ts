import type { ComponentType } from 'react'
import type { Control, FieldValues, Path } from 'react-hook-form'
import type { FormFieldHintComponentProps } from './form-field.types'

export interface FormFieldWatchedHintProps<Values extends FieldValues> {
  control: Control<Values>
  name: Path<Values>
  component: ComponentType<FormFieldHintComponentProps>
}
