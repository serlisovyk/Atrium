import type { ChartLegendProps } from '../../types'
import styles from './chart-legend.module.css'

export function ChartLegend({ label, items }: ChartLegendProps) {
  return (
    <ul aria-label={label} className={styles.legend}>
      {items.map(({ name, tone, shape, isDashed }) => (
        <li key={name} className={styles.item}>
          <span
            aria-hidden="true"
            data-shape={shape}
            data-dashed={isDashed}
            className={`${styles.swatch} ${styles[tone]}`}
          />
          {name}
        </li>
      ))}
    </ul>
  )
}
