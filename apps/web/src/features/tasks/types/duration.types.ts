import type { FieldErrorCode } from '@atrium/shared'

export interface ValidDuration {
  isValid: true
  minutes: number
}

export interface InvalidDuration {
  isValid: false
  code: FieldErrorCode
}

export type ParsedDuration = ValidDuration | InvalidDuration
