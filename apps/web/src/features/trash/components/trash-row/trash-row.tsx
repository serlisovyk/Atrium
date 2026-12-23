import { useTranslation } from 'react-i18next'
import { Badge, Button } from '@atrium/ui'
import { formatDateTime } from '@shared/utils/format-date-time'
import { getPersonName } from '@shared/utils/get-person-name'
import { useTrashRow } from '../../hooks'
import type { TrashRowProps } from '../../types'
import { PurgeTaskControl } from '../purge-task-control'
import styles from './trash-row.module.css'

export function TrashRow(props: TrashRowProps) {
  const { task } = props

  const { key, title, deletedAt, deletedBy, subtaskCount } = task

  const { t, i18n } = useTranslation()

  const {
    canRestore,
    canPurge,
    isRestoring,
    daysUntilPurge,
    errorMessage,
    restore,
    purge,
  } = useTrashRow(props)

  const date = formatDateTime(deletedAt, i18n.language)

  const name = getPersonName(deletedBy?.name, t)
  const deleted = t('trash.deleted', { date, name })

  const purgeCaption =
    daysUntilPurge > 1
      ? t('trash.purgeIn', { count: daysUntilPurge })
      : t('trash.purgeToday')

  return (
    <li className={styles.row}>
      <div className={styles.info}>
        <p className={styles.heading}>
          <Badge>{key}</Badge> <span className={styles.title}>{title}</span>
        </p>
        <p className={styles.meta}>
          <span>{deleted}</span>
          {subtaskCount > 0 && (
            <span>{t('trash.subtasks', { count: subtaskCount })}</span>
          )}
          <span>{purgeCaption}</span>
        </p>
        {errorMessage && (
          <p role="alert" className={styles.error}>
            {errorMessage}
          </p>
        )}
      </div>
      <div className={styles.actions}>
        {canRestore && (
          <Button
            variant="secondary"
            aria-label={t('trash.restore.named', { key })}
            disabled={isRestoring}
            onClick={restore}
          >
            {t('trash.restore.label')}
          </Button>
        )}
        {canPurge && <PurgeTaskControl task={task} onConfirm={purge} />}
      </div>
    </li>
  )
}
