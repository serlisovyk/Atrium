import { useTranslation } from 'react-i18next'
import { useCurrentLanguage } from '@shared/hooks'
import { getLocalizedText } from '@shared/i18n'
import { Markdown } from '@shared/markdown'
import { formatCalendarDate } from '@shared/utils/format-calendar-date'
import { PRIVACY_NAME, PRIVACY_TEXTS, PRIVACY_UPDATED_AT } from '../../constants'
import styles from './privacy-text.module.css'

export function PrivacyText() {
  const { t } = useTranslation()

  const language = useCurrentLanguage()

  const updatedAt = formatCalendarDate(PRIVACY_UPDATED_AT, language)

  return (
    <article className={styles.page} data-content-width="narrow">
      <header className={styles.header}>
        <h1 className={styles.title}>{t('privacy.title')}</h1>
        <p className={styles.updated}>
          {t('privacy.updatedAt', { date: updatedAt })}
        </p>
      </header>
      <Markdown>{getLocalizedText(PRIVACY_TEXTS, PRIVACY_NAME, language)}</Markdown>
    </article>
  )
}
