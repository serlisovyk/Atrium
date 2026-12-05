import type { FieldErrors } from '@atrium/shared'

export interface ParsedApiError {
  code: string | undefined
  fieldErrors: FieldErrors
}
