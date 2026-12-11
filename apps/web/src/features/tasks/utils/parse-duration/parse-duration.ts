import {
  FIELD_ERROR_CODE,
  TIME_ENTRY_MAX_MINUTES,
  TIME_ENTRY_MIN_MINUTES,
} from '@atrium/shared'
import { DURATION_PATTERN, MINUTES_PER_HOUR } from '../../constants'
import type { ParsedDuration } from '../../types'

export function parseDuration(input: string): ParsedDuration {
  const text = input.trim()

  if (text === '') return { isValid: false, code: FIELD_ERROR_CODE.REQUIRED }

  const match = DURATION_PATTERN.exec(text)

  if (!match) return { isValid: false, code: FIELD_ERROR_CODE.INVALID }

  const [, hours = '0', minutes = '0'] = match

  const totalMinutes =
    Math.round(Number(hours.replace(',', '.')) * MINUTES_PER_HOUR) + Number(minutes)

  if (totalMinutes < TIME_ENTRY_MIN_MINUTES) {
    return { isValid: false, code: FIELD_ERROR_CODE.INVALID }
  }

  if (totalMinutes > TIME_ENTRY_MAX_MINUTES) {
    return { isValid: false, code: FIELD_ERROR_CODE.TOO_LONG }
  }

  return { isValid: true, minutes: totalMinutes }
}
