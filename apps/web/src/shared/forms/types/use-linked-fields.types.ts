import type { FieldValues, UseFormGetValues, UseFormSetValue } from 'react-hook-form'
import type { FormFieldConfig } from './form-field.types'

export interface UseLinkedFieldsProps<Values extends FieldValues> {
  fields: readonly FormFieldConfig<Values>[]
  getValues: UseFormGetValues<Values>
  setValue: UseFormSetValue<Values>
  isSubmitted: boolean
}
