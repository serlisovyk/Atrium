import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import type { TaskSetAsideNoteProps } from '../../types'
import styles from './task-set-aside-note.module.css'

export function TaskSetAsideNote({ onRestore }: TaskSetAsideNoteProps) {
  const { t } = useTranslation()

  return (
    <p className={styles.note}>
      <span role="status">{t('tasks.editConflict.setAside')}</span>
      <Button variant="ghost" onClick={onRestore}>
        {t('tasks.editConflict.restore')}
      </Button>
    </p>
  )
}
