import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { SegmentedSwitch } from '@atrium/ui'
import { DraftNote } from '@shared/drafts'
import { Markdown } from '@shared/markdown'
import { PictureInsertStatus } from '@shared/picture-insert'
import { useTaskDescription } from '../../hooks'
import { TaskEditConflict } from '../task-edit-conflict'
import { TaskSetAsideNote } from '../task-set-aside-note'
import type { TaskDescriptionMode, TaskDescriptionProps } from '../../types'
import styles from './task-description.module.css'

export function TaskDescription(props: TaskDescriptionProps) {
  const { canEdit } = props

  const { t } = useTranslation()

  const headingId = useId()
  const errorId = useId()

  const {
    value,
    error,
    isEditing,
    isRestored,
    isConflicting,
    isSetAside,
    sectionRef,
    pictures,
    change,
    changeMode,
    toggle,
    showNew,
    keepMine,
    restore,
    cancelEditing,
    handleBlur,
    handleKeyDown,
  } = useTaskDescription(props)

  const hasValue = value !== ''

  return (
    <section
      ref={sectionRef}
      aria-labelledby={headingId}
      className={styles.description}
      onBlur={handleBlur}
    >
      <div className={styles.header}>
        <h3 id={headingId} className={styles.title}>
          {t('tasks.fields.description')}
        </h3>
        {canEdit && (
          <SegmentedSwitch<TaskDescriptionMode>
            label={t('forms.markdown.mode')}
            options={[
              { value: 'edit', label: t('forms.markdown.edit') },
              { value: 'view', label: t('forms.markdown.preview') },
            ]}
            value={isEditing ? 'edit' : 'view'}
            onChange={changeMode}
          />
        )}
      </div>
      {isRestored && <DraftNote onDiscard={cancelEditing} />}
      {(isEditing || pictures.isUploading) && (
        <textarea
          autoFocus
          hidden={!isEditing}
          value={value}
          className={styles.textarea}
          aria-labelledby={headingId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => change(event.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={pictures.handlePaste}
          onDragEnterCapture={pictures.handleDragOver}
          onDragOverCapture={pictures.handleDragOver}
          onDropCapture={pictures.handleDrop}
        />
      )}
      <PictureInsertStatus
        isUploading={pictures.isUploading}
        failures={pictures.failures}
      />
      {!isEditing && hasValue && (
        <div className={styles.preview}>
          <Markdown onChange={canEdit ? toggle : undefined}>{value}</Markdown>
        </div>
      )}
      {!isEditing && !hasValue && (
        <p className={styles.empty}>{t('tasks.description.empty')}</p>
      )}
      {isConflicting && (
        <TaskEditConflict onShowNew={showNew} onKeepMine={keepMine} />
      )}
      {isSetAside && <TaskSetAsideNote onRestore={restore} />}
      {error && (
        <p id={errorId} role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </section>
  )
}
