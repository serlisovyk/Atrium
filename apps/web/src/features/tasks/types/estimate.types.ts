import type { FieldErrorCode } from '@atrium/shared'

export interface ValidEstimate {
  isValid: true
  minutes: number | null
}

export interface InvalidEstimate {
  isValid: false
  code: FieldErrorCode
}

export type ParsedEstimate = ValidEstimate | InvalidEstimate

export interface EstimateUnits {
  hours: string
  minutes: string
}
