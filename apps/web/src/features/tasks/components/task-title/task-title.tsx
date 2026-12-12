import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { VisuallyHidden } from '@atrium/ui'
import { useTaskField } from '../../hooks'
import type { TaskTitleProps } from '../../types'
import styles from './task-title.module.css'

export function TaskTitle(props: TaskTitleProps) {
  const { task, projectKey, canEdit } = props

  const { t } = useTranslation()

  const inputId = useId()
  const errorId = useId()

  const { value, error, hold, change, commit, handleKeyDown } = useTaskField({
    task,
    projectKey,
    name: 'title',
  })

  return (
    <div className={styles.title}>
      <label htmlFor={inputId}>
        <VisuallyHidden>{t('tasks.fields.title')}</VisuallyHidden>
      </label>
      <textarea
        id={inputId}
        rows={1}
        value={value}
        readOnly={!canEdit}
        className={styles.input}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onFocus={hold}
        onChange={(event) => change(event.target.value)}
        onBlur={commit}
        onKeyDown={handleKeyDown}
      />
      {error && (
        <p id={errorId} role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}
