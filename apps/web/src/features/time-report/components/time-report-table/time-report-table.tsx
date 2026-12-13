import type { TimeReportTableProps } from '../../types'
import styles from './time-report-table.module.css'

export function TimeReportTable({ label, children }: TimeReportTableProps) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className={styles.region}>
      <table aria-label={label} className={styles.table}>
        {children}
      </table>
    </div>
  )
}
