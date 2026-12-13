import { TIME_REPORT_MS_PER_DAY } from '@atrium/shared'
import { ISO_DAY_LENGTH } from '../../constants'

export function shiftDay(day: string, offset: number) {
  const shifted = new Date(Date.parse(day) + offset * TIME_REPORT_MS_PER_DAY)

  return shifted.toISOString().slice(0, ISO_DAY_LENGTH)
}
