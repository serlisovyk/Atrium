import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { parseApiError } from '@shared/api'
import { applyFieldErrors } from '@shared/forms'
import type { FormErrorKind } from '../../types'
import { toFormErrorKind } from '../to-form-error-kind'

export function resolveFormError<Values extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<Values>,
  fields: readonly Path<Values>[],
): FormErrorKind | undefined {
  const { code, fieldErrors } = parseApiError(error)

  const hasFieldErrors = applyFieldErrors(setError, fields, fieldErrors)

  if (hasFieldErrors) return

  return toFormErrorKind(code)
}
