import { PersonStanding } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH, Tooltip } from '@atrium/ui'
import type { HeaderControlProps } from '../../types'
import { AccessibilityDialog } from '../accessibility-dialog'
import styles from './accessibility-button.module.css'

export function AccessibilityButton({ hasTooltip }: HeaderControlProps) {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  const label = t('preferences.accessibility.label')

  const button = (
    <Button
      variant="ghost"
      aria-label={label}
      aria-haspopup="dialog"
      onClick={() => setIsOpen(true)}
    >
      <PersonStanding
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      <span className={styles.label}>{label}</span>
    </Button>
  )

  return (
    <>
      {hasTooltip ? (
        <Tooltip label={label} placement="bottom">
          {button}
        </Tooltip>
      ) : (
        button
      )}
      <AccessibilityDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  )
}
