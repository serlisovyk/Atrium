import type { BurndownChartProps } from './burndown-chart.types'
import type { BurndownHeadingLevel } from './burndown-heading-level.types'

export interface SprintBurndownProps extends BurndownChartProps {
  title: string
  level: BurndownHeadingLevel
  isRemembered: boolean
}
