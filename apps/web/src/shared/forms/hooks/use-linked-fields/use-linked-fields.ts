import { useRef } from 'react'
import type { FieldValues, Path } from 'react-hook-form'
import type { UseLinkedFieldsProps } from '../../types'

export function useLinkedFields<Values extends FieldValues>(
  props: UseLinkedFieldsProps<Values>,
) {
  const { fields, getValues, setValue, isSubmitted } = props

  const typedNamesRef = useRef(new Set<Path<Values>>())

  const linkChange = (name: Path<Values>) => {
    const field = fields.find((candidate) => candidate.name === name)

    const typedValue = getValues(name)
    const value = field?.normalize?.(typedValue) ?? typedValue

    if (value !== typedValue) setValue(name, value, { shouldValidate: isSubmitted })

    if (field?.suggestFrom && value) typedNamesRef.current.add(name)

    if (field?.suggestFrom && !value) typedNamesRef.current.delete(name)

    for (const { name: dependentName, suggestFrom } of fields) {
      if (suggestFrom?.name !== name) continue

      if (typedNamesRef.current.has(dependentName)) continue

      setValue(dependentName, suggestFrom.derive(value), {
        shouldValidate: isSubmitted,
      })
    }
  }

  return { linkChange }
}
