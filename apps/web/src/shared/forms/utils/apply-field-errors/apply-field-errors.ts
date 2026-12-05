import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import type { FieldErrors } from '@atrium/shared'
import { SERVER_ERROR_TYPE } from '../../constants'

export function applyFieldErrors<Values extends FieldValues>(
  setError: UseFormSetError<Values>,
  fields: readonly Path<Values>[],
  fieldErrors: FieldErrors,
) {
  let hasApplied = false

  for (const field of fields) {
    const code = fieldErrors[field]

    if (!code) continue

    setError(field, { type: SERVER_ERROR_TYPE, message: code })
    hasApplied = true
  }

  return hasApplied
}
