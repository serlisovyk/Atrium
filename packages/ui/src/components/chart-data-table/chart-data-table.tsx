import { CHART_EMPTY_VALUE } from '@ui/constants'
import type { ChartDataTableProps } from '../../types'
import styles from './chart-data-table.module.css'

export function ChartDataTable(props: ChartDataTableProps) {
  const { label, xAxisLabel, labels, series, reference } = props

  return (
    <table className={styles.table}>
      <caption>{label}</caption>
      <thead>
        <tr>
          <th scope="col">{xAxisLabel}</th>
          {series.map(({ name }) => (
            <th key={name} scope="col">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {labels.map((rowLabel, index) => (
          <tr key={`${index}-${rowLabel}`}>
            <th scope="row">{rowLabel}</th>
            {series.map(({ name, values }) => (
              <td key={name}>{values[index] ?? CHART_EMPTY_VALUE}</td>
            ))}
          </tr>
        ))}
      </tbody>
      {reference && (
        <tfoot>
          <tr>
            <th scope="row">{reference.name}</th>
            <td colSpan={series.length}>{reference.value}</td>
          </tr>
        </tfoot>
      )}
    </table>
  )
}
