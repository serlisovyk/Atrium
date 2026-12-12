import { useId } from 'react'
import type { TextFieldProps } from '../../types'
import styles from './text-field.module.css'
import { joinIds } from './utils'

export function TextField(props: TextFieldProps) {
  const {
    label,
    hint,
    error,
    action,
    variant,
    id,
    className,
    'aria-describedby': describedBy,
    ...rest
  } = props

  const generatedId = useId()

  const inputId = id ?? generatedId
  const hintId = `${inputId}-hint`
  const errorId = `${inputId}-error`

  const fieldClassNames = [styles.field, className].filter(Boolean).join(' ')
  const inputDescribedBy = joinIds(describedBy, hint && hintId, error && errorId)

  return (
    <div className={fieldClassNames} data-variant={variant}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <div className={styles.control}>
        <input
          {...rest}
          id={inputId}
          className={styles.input}
          aria-invalid={error ? true : undefined}
          aria-describedby={inputDescribedBy}
        />
        {action}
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
