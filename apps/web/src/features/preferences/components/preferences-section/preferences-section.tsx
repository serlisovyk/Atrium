import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { AccessibilitySection } from '../accessibility-section'
import { LanguageSwitch } from '../language-switch'
import { PreferenceBlock } from '../preference-block'
import { ThemeSwitch } from '../theme-switch'
import styles from './preferences-section.module.css'

export function PreferencesSection() {
  const { t } = useTranslation()

  const headingId = useId()

  return (
    <>
      <section aria-labelledby={headingId} className={styles.section}>
        <h2 id={headingId} className={styles.title}>
          {t('preferences.section.title')}
        </h2>
        <div className={styles.blocks}>
          <PreferenceBlock label={t('preferences.language.label')}>
            <LanguageSwitch />
          </PreferenceBlock>
          <PreferenceBlock label={t('preferences.theme.label')}>
            <ThemeSwitch />
          </PreferenceBlock>
        </div>
        <p className={styles.hint}>{t('preferences.section.hint')}</p>
      </section>
      <AccessibilitySection />
    </>
  )
}
