import { useWatch, type FieldValues } from 'react-hook-form'
import type { FormFieldWatchedHintProps } from '../../types'

export function FormFieldWatchedHint<Values extends FieldValues>(
  props: FormFieldWatchedHintProps<Values>,
) {
  const { control, name, component: Hint } = props

  const value: unknown = useWatch({ control, name })

  if (typeof value !== 'string') return null

  return <Hint value={value} />
}
