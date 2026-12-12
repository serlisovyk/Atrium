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

export interface EstimateFieldValues {
  estimate: string
}

export interface LabelsFieldValues {
  labelIds: string[]
}

export interface PointsFieldValues {
  points: string
}

export interface SprintFieldValues {
  sprintId: string
}

export interface EstimateAndPoints {
  estimateMinutes: number | null
  points: number | null
}

export interface EstimateUnits {
  hours: string
  minutes: string
}
