import { NO_POINTS_VALUE } from '../../constants'
import type { EstimateAndPoints, EstimateUnits } from '../../types'
import { formatEstimate } from '../format-estimate'

export function toEstimateAndPointsValues(
  source: EstimateAndPoints,
  units: EstimateUnits,
) {
  const { estimateMinutes, points } = source

  const estimate =
    estimateMinutes === null ? '' : formatEstimate(estimateMinutes, units)

  const pointsValue = points === null ? NO_POINTS_VALUE : String(points)

  return { estimate, points: pointsValue }
}
