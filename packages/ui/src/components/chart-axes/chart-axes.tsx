import {
  CHART_HEIGHT,
  CHART_LABEL_GAP,
  CHART_LABEL_WIDTH,
  CHART_TICK_GAP,
  CHART_TITLE_GAP,
} from '@ui/constants'
import { getChartBand } from '@ui/utils/get-chart-band'
import { getChartY } from '@ui/utils/get-chart-y'
import { getLabelStep } from '@ui/utils/get-label-step'
import type { ChartAxesProps } from '../../types'
import styles from './chart-axes.module.css'

export function ChartAxes(props: ChartAxesProps) {
  const { plot, ticks, labels, xAxisLabel, yAxisLabel } = props

  const max = ticks.at(-1) ?? 1

  const bottom = plot.top + plot.height

  const step = getLabelStep(labels.length, plot.width, CHART_LABEL_WIDTH)

  return (
    <g aria-hidden="true">
      {ticks.map((tick) => {
        const y = getChartY(tick, max, plot)

        return (
          <g key={tick}>
            <line
              x1={plot.left}
              x2={plot.left + plot.width}
              y1={y}
              y2={y}
              className={tick === 0 ? styles.axis : styles.grid}
            />
            <text
              x={plot.left - CHART_TICK_GAP}
              y={y}
              dominantBaseline="middle"
              textAnchor="end"
              className={styles.tick}
            >
              {tick}
            </text>
          </g>
        )
      })}
      {labels.map((label, index) => {
        if (index % step !== 0) return null

        const { center } = getChartBand(index, labels.length, plot)

        return (
          <text
            key={`${index}-${label}`}
            data-x-label
            x={center}
            y={bottom + CHART_LABEL_GAP}
            textAnchor="middle"
            className={styles.tick}
          >
            {label}
          </text>
        )
      })}
      <text
        x={plot.left + plot.width / 2}
        y={CHART_HEIGHT - CHART_TITLE_GAP}
        textAnchor="middle"
        className={styles.title}
      >
        {xAxisLabel}
      </text>
      <text
        transform={`rotate(-90 ${CHART_TITLE_GAP * 2} ${plot.top + plot.height / 2})`}
        x={CHART_TITLE_GAP * 2}
        y={plot.top + plot.height / 2}
        textAnchor="middle"
        className={styles.title}
      >
        {yAxisLabel}
      </text>
    </g>
  )
}
