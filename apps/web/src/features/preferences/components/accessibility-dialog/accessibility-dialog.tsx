import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { HelpTopicLink } from '@shared/components/help-topic-link'
import { HELP_SECTION_ID } from '@shared/constants'
import type { AccessibilityDialogProps } from '../../types'
import { AccessibilitySettings } from '../accessibility-settings'
import styles from './accessibility-dialog.module.css'

export function AccessibilityDialog({ isOpen, onClose }: AccessibilityDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog
      title={t('preferences.accessibility.label')}
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={onClose}
    >
      <div className={styles.body}>
        <AccessibilitySettings />
        <HelpTopicLink section={HELP_SECTION_ID.ACCESSIBILITY} onClick={onClose}>
          {t('preferences.accessibility.info')}
        </HelpTopicLink>
      </div>
    </Dialog>
  )
}
