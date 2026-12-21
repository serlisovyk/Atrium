import { useId } from 'react'
import { joinIds } from '../text-field/utils'
import type { CheckboxGridProps } from '../../types'
import styles from './checkbox-grid.module.css'

export function CheckboxGrid(props: CheckboxGridProps) {
  const {
    label,
    rows,
    columns,
    value,
    hint,
    error,
    action,
    describedBy: externalDescribedBy,
    isDisabled = false,
    onChange,
    onBlur,
  } = props

  const id = useId()

  const labelId = `${id}-label`
  const hintId = `${id}-hint`
  const errorId = `${id}-error`

  const toggle = (cell: string) => {
    if (value.includes(cell)) {
      onChange(value.filter((item) => item !== cell))

      return
    }

    onChange([...value, cell])
  }

  return (
    <div
      role="group"
      className={styles.field}
      aria-labelledby={labelId}
      aria-describedby={joinIds(
        externalDescribedBy,
        hint && hintId,
        error && errorId,
      )}
    >
      <div className={styles.header}>
        <span id={labelId} className={styles.label}>
          {label}
        </span>
        {action}
      </div>
      <table className={styles.table}>
        <thead>
          <tr>
            <td />
            {columns.map((column) => (
              <th key={column.value} scope="col" className={styles.column}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.value}>
              <th scope="row" className={styles.row}>
                {row.label}
              </th>
              {columns.map((column) => {
                const cell = `${row.value}:${column.value}`

                return (
                  <td key={column.value} className={styles.cell}>
                    <input
                      type="checkbox"
                      className={styles.checkbox}
                      aria-label={`${row.label}: ${column.label}`}
                      disabled={isDisabled}
                      checked={value.includes(cell)}
                      onChange={() => toggle(cell)}
                      onBlur={onBlur}
                    />
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}
