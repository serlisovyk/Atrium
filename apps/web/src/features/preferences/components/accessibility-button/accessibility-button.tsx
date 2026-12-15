import { PersonStanding } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import { AccessibilityDialog } from '../accessibility-dialog'
import styles from './accessibility-button.module.css'

export function AccessibilityButton() {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button
        variant="ghost"
        aria-label={t('preferences.accessibility.label')}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        <PersonStanding
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
        <span className={styles.label}>{t('preferences.accessibility.label')}</span>
      </Button>
      <AccessibilityDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  )
}
