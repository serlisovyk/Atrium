import { formatEstimate } from '../../utils'
import { useEstimateUnits } from '../use-estimate-units'

export function useFormatEstimate() {
  const units = useEstimateUnits()

  return (minutes: number) => formatEstimate(minutes, units)
}
