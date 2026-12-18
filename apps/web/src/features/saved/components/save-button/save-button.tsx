import { Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import type { SaveButtonProps } from '../../types'
import styles from './save-button.module.css'

export function SaveButton({ isSaved, name, className, onToggle }: SaveButtonProps) {
  const { t } = useTranslation()

  const action = isSaved ? t('saved.remove') : t('saved.save')

  const label = name === undefined ? action : t('saved.named', { action, name })

  return (
    <Button
      variant="ghost"
      className={[styles.button, className].filter(Boolean).join(' ')}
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
