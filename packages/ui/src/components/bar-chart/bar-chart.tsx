import {
  CHART_BAR_GAP,
  CHART_BAR_MAX_WIDTH,
  CHART_FALLBACK_WIDTH,
  CHART_HEIGHT,
} from '@ui/constants'
import { useElementWidth } from '@ui/hooks'
import { getChartBand } from '@ui/utils/get-chart-band'
import { getChartPlot } from '@ui/utils/get-chart-plot'
import { getChartTicks } from '@ui/utils/get-chart-ticks'
import { getChartY } from '@ui/utils/get-chart-y'
import type { BarChartProps, ChartLegendItem } from '../../types'
import { ChartAxes } from '../chart-axes'
import { ChartColumns } from '../chart-columns'
import { ChartDataTable } from '../chart-data-table'
import { ChartLegend } from '../chart-legend'
import styles from './bar-chart.module.css'

export function BarChart(props: BarChartProps) {
  const { label, labels, series, xAxisLabel, yAxisLabel, reference } = props

  const { ref, width } = useElementWidth(CHART_FALLBACK_WIDTH)

  const plot = getChartPlot(width)

  const values = series.flatMap((item) => item.values)

  const ticks = getChartTicks(
    Math.max(0, reference?.value ?? 0, ...values.map((value) => value ?? 0)),
  )

  const max = ticks.at(-1) ?? 1

  const legend: ChartLegendItem[] = series.map(({ name, tone }) => ({
    name,
    tone,
    shape: 'square',
    isDashed: false,
  }))

  if (reference) {
    legend.push({
      name: reference.name,
      tone: 'muted',
      shape: 'line',
      isDashed: true,
    })
  }

  const barWidth = Math.min(
    CHART_BAR_MAX_WIDTH,
    ((plot.width / Math.max(labels.length, 1)) * (1 - CHART_BAR_GAP)) /
      Math.max(series.length, 1),
  )

  const bottom = plot.top + plot.height

  return (
    <figure ref={ref} className={styles.chart}>
      <ChartLegend label={label} items={legend} />
      <div className={styles.plot}>
        <svg
          width={width}
          height={CHART_HEIGHT}
          focusable="false"
          aria-hidden="true"
          className={styles.svg}
        >
          <ChartAxes
            plot={plot}
            ticks={ticks}
            labels={labels}
            xAxisLabel={xAxisLabel}
            yAxisLabel={yAxisLabel}
          />
          {labels.map((categoryLabel, index) => {
            const { center } = getChartBand(index, labels.length, plot)

            const groupStart = center - (barWidth * series.length) / 2

            return (
              <g key={`${index}-${categoryLabel}`}>
                {series.map(({ name, values: seriesValues, tone }, seriesIndex) => {
                  const value = seriesValues[index] ?? 0

                  const y = getChartY(value, max, plot)

                  return (
                    <rect
                      key={name}
                      data-bar
                      x={groupStart + seriesIndex * barWidth}
                      y={y}
                      width={barWidth}
                      height={bottom - y}
                      className={`${styles.bar} ${styles[tone]}`}
                    />
                  )
                })}
              </g>
            )
          })}
          {reference && (
            <line
              data-reference
              x1={plot.left}
              x2={plot.left + plot.width}
              y1={getChartY(reference.value, max, plot)}
              y2={getChartY(reference.value, max, plot)}
              className={styles.reference}
            />
          )}
        </svg>
        <ChartColumns plot={plot} labels={labels} series={series} />
      </div>
      <ChartDataTable
        label={label}
        xAxisLabel={xAxisLabel}
        labels={labels}
        series={series}
        reference={reference}
      />
    </figure>
  )
}
