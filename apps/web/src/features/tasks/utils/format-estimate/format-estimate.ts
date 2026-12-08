import { MINUTES_PER_HOUR } from '../../constants'
import type { EstimateUnits } from '../../types'

export function formatEstimate(totalMinutes: number, units: EstimateUnits) {
  const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR)
  const minutes = totalMinutes % MINUTES_PER_HOUR

  const parts = []

  if (hours > 0) parts.push(`${hours}${units.hours}`)

  if (minutes > 0) parts.push(`${minutes}${units.minutes}`)

  if (parts.length === 0) return `0${units.minutes}`

  return parts.join(' ')
}
