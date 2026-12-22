import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { VisuallyHidden } from '@atrium/ui'
import { DraftNote } from '@shared/drafts'
import { useTaskTitle } from '../../hooks'
import type { TaskTitleProps } from '../../types'
import { TaskEditConflict } from '../task-edit-conflict'
import { TaskSetAsideNote } from '../task-set-aside-note'
import styles from './task-title.module.css'

export function TaskTitle(props: TaskTitleProps) {
  const { canEdit } = props

  const { t } = useTranslation()

  const inputId = useId()
  const errorId = useId()

  const {
    value,
    error,
    isRestored,
    isConflicting,
    isSetAside,
    inputRef,
    hold,
    change,
    commit,
    handleKeyDown,
    discardDraft,
    showNewValue,
    keepValue,
    restoreValue,
  } = useTaskTitle(props)

  return (
    <div className={styles.title}>
      <label htmlFor={inputId}>
        <VisuallyHidden>{t('tasks.fields.title')}</VisuallyHidden>
      </label>
      <textarea
        ref={inputRef}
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
      {isRestored && <DraftNote onDiscard={discardDraft} />}
      {isConflicting && (
        <TaskEditConflict onShowNew={showNewValue} onKeepMine={keepValue} />
      )}
      {isSetAside && <TaskSetAsideNote onRestore={restoreValue} />}
      {error && (
        <p id={errorId} role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}
