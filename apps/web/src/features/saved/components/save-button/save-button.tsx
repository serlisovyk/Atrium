import { Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import type { SaveButtonProps } from '../../types'
import styles from './save-button.module.css'

export function SaveButton({ isSaved, onToggle }: SaveButtonProps) {
  const { t } = useTranslation()

  const label = isSaved ? t('saved.remove') : t('saved.save')

  return (
    <Button
      variant="ghost"
      className={styles.button}
      aria-label={label}
      aria-pressed={isSaved}
      onClick={onToggle}
    >
      <Star
        className={styles.icon}
        data-saved={isSaved}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
    </Button>
  )
}
