import type { FieldValues, Path } from 'react-hook-form'
import { toSavedText } from '@shared/utils/to-saved-text'

export function findUploadingFields<Values extends FieldValues>(
  names: readonly Path<Values>[],
  values: Values,
  isRunning: (key: string) => boolean,
) {
  return names.filter((name) => {
    const value: unknown = values[name]

    return typeof value === 'string' && toSavedText(value, isRunning) === null
  })
}
