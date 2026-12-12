import {
  CHART_FALLBACK_WIDTH,
  CHART_HEIGHT,
  CHART_MARKER_LABEL_EDGE,
  CHART_MARKER_LABEL_GAP,
  CHART_POINT_MAX_COUNT,
} from '@ui/constants'
import { useElementWidth } from '@ui/hooks'
import type { ChartLegendItem, ChartPoint, LineChartProps } from '@ui/types'
import { getChartBand } from '@ui/utils/get-chart-band'
import { getChartPlot } from '@ui/utils/get-chart-plot'
import { getChartTicks } from '@ui/utils/get-chart-ticks'
import { getChartY } from '@ui/utils/get-chart-y'
import { ChartAxes } from '../chart-axes'
import { ChartColumns } from '../chart-columns'
import { ChartDataTable } from '../chart-data-table'
import { ChartLegend } from '../chart-legend'
import { buildLinePath } from './utils'
import styles from './line-chart.module.css'

export function LineChart(props: LineChartProps) {
  const { label, labels, series, xAxisLabel, yAxisLabel, marker } = props

  const { ref, width } = useElementWidth(CHART_FALLBACK_WIDTH)

  const plot = getChartPlot(width)

  const values = series.flatMap((item) => item.values)

  const ticks = getChartTicks(Math.max(0, ...values.map((value) => value ?? 0)))

  const max = ticks.at(-1) ?? 1

  const legend: ChartLegendItem[] = series.map(
    ({ name, tone, isDashed = false }) => ({
      name,
      tone,
      shape: 'line',
      isDashed,
    }),
  )

  const showsPoints = labels.length <= CHART_POINT_MAX_COUNT

  const markerX = marker ? getChartBand(marker.index, labels.length, plot).center : 0

  const isMarkerNearEdge = markerX > plot.left + plot.width * CHART_MARKER_LABEL_EDGE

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
          {marker && (
            <>
              <line
                data-marker
                x1={markerX}
                x2={markerX}
                y1={plot.top}
                y2={plot.top + plot.height}
                className={styles.marker}
              />
              <text
                x={markerX}
                y={plot.top - CHART_MARKER_LABEL_GAP}
                textAnchor={isMarkerNearEdge ? 'end' : 'middle'}
                className={styles.markerLabel}
              >
                {marker.label}
              </text>
            </>
          )}
          {series.map(({ name, values: seriesValues, tone, isDashed = false }) => {
            const points = seriesValues.map((value, index): ChartPoint | null => {
              if (value === null) return null

              return {
                x: getChartBand(index, labels.length, plot).center,
                y: getChartY(value, max, plot),
              }
            })

            const path = buildLinePath(points)

            return (
              <g key={name} className={styles[tone]}>
                {path && (
                  <path
                    data-series
                    data-dashed={isDashed}
                    d={path}
                    className={styles.line}
                  />
                )}
                {showsPoints &&
                  points.map((point, index) => {
                    if (!point) return null

                    return (
                      <circle
                        key={`${index}-${labels[index]}`}
                        data-point
                        cx={point.x}
                        cy={point.y}
                        className={styles.point}
                      />
                    )
                  })}
              </g>
            )
          })}
        </svg>
        <ChartColumns plot={plot} labels={labels} series={series} />
      </div>
      <ChartDataTable
        label={label}
        xAxisLabel={xAxisLabel}
        labels={labels}
        series={series}
      />
    </figure>
  )
}
