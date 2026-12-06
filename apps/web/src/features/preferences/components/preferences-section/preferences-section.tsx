import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LanguageSwitch } from '../language-switch'
import { ThemeSwitch } from '../theme-switch'
import styles from './preferences-section.module.css'

export function PreferencesSection() {
  const { t } = useTranslation()

  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('preferences.section.title')}
      </h2>
      <p className={styles.hint}>{t('preferences.section.hint')}</p>
      <div className={styles.switches}>
        <LanguageSwitch />
        <ThemeSwitch />
      </div>
    </section>
  )
}
