import type { FieldErrors } from '@atrium/shared'

export interface ParsedFormError {
  code: string | undefined
  fieldErrors: FieldErrors
}
