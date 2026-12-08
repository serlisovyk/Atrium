import {
  FIELD_ERROR_CODE,
  TASK_ESTIMATE_MAX_MINUTES,
  TASK_ESTIMATE_STEP_MINUTES,
} from '@atrium/shared'
import { ESTIMATE_PATTERN, MINUTES_PER_HOUR } from '../../constants'
import type { ParsedEstimate } from '../../types'

export function parseEstimate(input: string): ParsedEstimate {
  const text = input.trim()

  if (text === '') return { isValid: true, minutes: null }

  const match = ESTIMATE_PATTERN.exec(text)

  if (!match) return { isValid: false, code: FIELD_ERROR_CODE.INVALID }

  const [, hours = '0', minutes = '0'] = match

  const totalMinutes = Number(hours) * MINUTES_PER_HOUR + Number(minutes)

  if (totalMinutes === 0) return { isValid: false, code: FIELD_ERROR_CODE.INVALID }

  if (totalMinutes > TASK_ESTIMATE_MAX_MINUTES) {
    return { isValid: false, code: FIELD_ERROR_CODE.TOO_LONG }
  }

  if (totalMinutes % TASK_ESTIMATE_STEP_MINUTES !== 0) {
    return { isValid: false, code: FIELD_ERROR_CODE.ESTIMATE_STEP }
  }

  return { isValid: true, minutes: totalMinutes }
}
