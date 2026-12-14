import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import type { DraftNoteProps } from '../../types'
import styles from './draft-note.module.css'

export function DraftNote({ onDiscard }: DraftNoteProps) {
  const { t } = useTranslation()

  return (
    <p className={styles.note}>
      <span>{t('common.draftRestored')}</span>
      <Button variant="ghost" onClick={onDiscard}>
        {t('common.cancel')}
      </Button>
    </p>
  )
}
