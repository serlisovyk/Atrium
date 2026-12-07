import { ChevronDown } from 'lucide-react'
import { useId } from 'react'
import { ICON_STROKE_WIDTH } from '../../constants'
import type { SelectFieldProps } from '../../types'
import { joinIds } from '../text-field/utils'
import styles from './select-field.module.css'

export function SelectField(props: SelectFieldProps) {
  const {
    label,
    options,
    hint,
    error,
    id,
    className,
    'aria-describedby': describedBy,
    ...rest
  } = props

  const generatedId = useId()

  const selectId = id ?? generatedId
  const hintId = `${selectId}-hint`
  const errorId = `${selectId}-error`

  const fieldClassNames = [styles.field, className].filter(Boolean).join(' ')
  const selectDescribedBy = joinIds(describedBy, hint && hintId, error && errorId)

  return (
    <div className={fieldClassNames}>
      <label htmlFor={selectId} className={styles.label}>
        {label}
      </label>
      <div className={styles.control}>
        <select
          {...rest}
          id={selectId}
          className={styles.select}
          aria-invalid={error ? true : undefined}
          aria-describedby={selectDescribedBy}
        >
          {options.map(({ value, label: optionLabel }) => (
            <option key={value} value={value}>
              {optionLabel}
            </option>
          ))}
        </select>
        <ChevronDown
          className={styles.arrow}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      </div>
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
