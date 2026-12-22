import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import type { TaskEditConflictProps } from '../../types'
import styles from './task-edit-conflict.module.css'

export function TaskEditConflict({ onShowNew, onKeepMine }: TaskEditConflictProps) {
  const { t } = useTranslation()

  return (
    <div role="alert" className={styles.conflict}>
      <p>{t('tasks.editConflict.message')}</p>
      <div className={styles.actions}>
        <Button onClick={onShowNew}>{t('tasks.editConflict.showNew')}</Button>
        <Button onClick={onKeepMine}>{t('tasks.editConflict.keepMine')}</Button>
      </div>
    </div>
  )
}
