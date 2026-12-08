import { useId } from 'react'
import type { TextareaFieldProps } from '../../types'
import { joinIds } from '../text-field/utils'
import styles from './textarea-field.module.css'

export function TextareaField(props: TextareaFieldProps) {
  const {
    label,
    hint,
    error,
    action,
    isCollapsed = false,
    id,
    className,
    'aria-describedby': describedBy,
    ...rest
  } = props

  const generatedId = useId()

  const textareaId = id ?? generatedId
  const hintId = `${textareaId}-hint`
  const errorId = `${textareaId}-error`

  const fieldClassNames = [styles.field, className].filter(Boolean).join(' ')
  const textareaDescribedBy = joinIds(describedBy, hint && hintId, error && errorId)

  return (
    <div className={fieldClassNames}>
      <div className={styles.header}>
        <label htmlFor={textareaId} className={styles.label}>
          {label}
        </label>
        {action}
      </div>
      <textarea
        {...rest}
        id={textareaId}
        hidden={isCollapsed}
        className={styles.textarea}
        aria-invalid={error ? true : undefined}
        aria-describedby={textareaDescribedBy}
      />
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
