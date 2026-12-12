import { getChartBand } from '@ui/utils/get-chart-band'
import type { ChartColumnsProps } from '../../types'
import { Tooltip } from '../tooltip'
import { useChartColumns } from './hooks'
import { toColumnRows } from './utils'
import styles from './chart-columns.module.css'

export function ChartColumns({ plot, labels, series }: ChartColumnsProps) {
  const { containerRef, activeIndex, handleKeyDown, handleFocus } = useChartColumns(
    labels.length,
  )

  return (
    <div ref={containerRef} className={styles.columns}>
      {labels.map((label, index) => {
        const { start, width } = getChartBand(index, labels.length, plot)

        const rows = toColumnRows(series, index)

        const name = `${label}: ${rows.map((row) => `${row.name} ${row.value}`).join(', ')}`

        const tooltip = (
          <span className={styles.tooltip}>
            <span className={styles.tooltipTitle}>{label}</span>
            {rows.map((row) => (
              <span key={row.name}>{`${row.name}: ${row.value}`}</span>
            ))}
          </span>
        )

        return (
          <div
            key={`${index}-${label}`}
            className={styles.column}
            style={{ left: start, top: plot.top, width, height: plot.height }}
          >
            <Tooltip label={tooltip} placement="top">
              <div
                role="img"
                aria-label={name}
                tabIndex={index === activeIndex ? 0 : -1}
                className={styles.hit}
                style={{ height: plot.height }}
                onFocus={() => handleFocus(index)}
                onKeyDown={(event) => handleKeyDown(event, index)}
              />
            </Tooltip>
          </div>
        )
      })}
    </div>
  )
}
