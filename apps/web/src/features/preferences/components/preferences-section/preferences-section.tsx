import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LanguageMenu } from '../language-menu'
import { ThemeMenu } from '../theme-menu'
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
      <div className={styles.menus}>
        <LanguageMenu />
        <ThemeMenu />
      </div>
    </section>
  )
}
