import { CHART_TICK_COUNT } from '@ui/constants'

const STEP_FACTORS = [1, 2, 5, 10]

function getStep(roughStep: number) {
  const magnitude = 10 ** Math.floor(Math.log10(roughStep))

  const factor = STEP_FACTORS.find((candidate) => {
    return candidate * magnitude >= roughStep
  })

  return Math.max(1, (factor ?? 10) * magnitude)
}

export function getChartTicks(max: number) {
  const top = Number.isFinite(max) ? Math.max(0, max) : 0

  const step = getStep(Math.max(top, 1) / CHART_TICK_COUNT)

  const count = Math.max(1, Math.ceil(top / step))

  return Array.from({ length: count + 1 }, (_, index) => index * step)
}
