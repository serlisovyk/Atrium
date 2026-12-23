import { Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ConfirmDialog, ICON_STROKE_WIDTH } from '@atrium/ui'
import { getPersonName } from '@shared/utils/get-person-name'
import { useEstimateUnits, useTimeEntryRow } from '../../hooks'
import type { TimeEntryRowProps } from '../../types'
import { formatEstimate } from '../../utils'
import { EditTimeEntryForm } from '../edit-time-entry-form'
import styles from './time-entry-row.module.css'
import { formatCalendarDate } from '@shared/utils/format-calendar-date'

export function TimeEntryRow(props: TimeEntryRowProps) {
  const { entry, task, projectKey } = props
  const { author, date, minutes, note } = entry

  const { t, i18n } = useTranslation()

  const units = useEstimateUnits()

  const {
    editorId,
    editButtonRef,
    canChange,
    isEditing,
    isDeleting,
    isDeleteFailed,
    toggleEdit,
    stopEdit,
    startDelete,
    stopDelete,
    remove,
  } = useTimeEntryRow(props)

  return (
    <li className={styles.row}>
      <span className={styles.author}>{getPersonName(author?.name, t)}</span>
      <time dateTime={date} className={styles.date}>
        {formatCalendarDate(date, i18n.language)}
      </time>
      <span className={styles.minutes}>{formatEstimate(minutes, units)}</span>
      {canChange && (
        <span className={styles.actions}>
          <Button
            ref={editButtonRef}
            variant="ghost"
            className={styles.action}
            aria-label={t('tasks.time.edit.label')}
            aria-expanded={isEditing}
            aria-controls={isEditing ? editorId : undefined}
            onClick={toggleEdit}
          >
            <Pencil
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
          </Button>
          <Button
            variant="ghost"
            className={styles.action}
            aria-label={t('tasks.time.delete.label')}
            onClick={startDelete}
          >
            <Trash2
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
          </Button>
        </span>
      )}
      {!isEditing && note !== '' && <p className={styles.note}>{note}</p>}
      {isDeleteFailed && (
        <p role="alert" className={styles.error}>
          {t('tasks.time.delete.error')}
        </p>
      )}
      {isEditing && (
        <div id={editorId} className={styles.editor}>
          <EditTimeEntryForm
            entry={entry}
            task={task}
            projectKey={projectKey}
            onClose={stopEdit}
          />
        </div>
      )}
      {isDeleting && (
        <ConfirmDialog
          title={t('tasks.time.delete.title')}
          description={t('tasks.time.delete.description')}
          confirmLabel={t('tasks.time.delete.confirm')}
          cancelLabel={t('common.cancel')}
          closeLabel={t('shell.close')}
          isOpen
          onConfirm={remove}
          onClose={stopDelete}
        />
      )}
    </li>
  )
}
