import { useWatch, type FieldValues } from 'react-hook-form'
import type { FormFieldVisibilityProps } from '../../types'

export function FormFieldVisibility<Values extends FieldValues>(
  props: FormFieldVisibilityProps<Values>,
) {
  const { condition, control, children } = props

  const watched: unknown = useWatch({ control, name: condition.name })

  if (watched !== condition.value) return null

  return children
}
