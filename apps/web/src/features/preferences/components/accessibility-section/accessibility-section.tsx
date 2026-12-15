import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { AccessibilitySettings } from '../accessibility-settings'
import styles from './accessibility-section.module.css'

export function AccessibilitySection() {
  const { t } = useTranslation()

  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('preferences.accessibility.label')}
      </h2>
      <AccessibilitySettings />
    </section>
  )
}
