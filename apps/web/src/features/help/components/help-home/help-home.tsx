import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import { PrivacyLink } from '@shared/components/privacy-link'
import { ROUTES } from '@shared/config'
import { HELP_SECTIONS, HELP_START_CARDS } from '../../constants'
import styles from './help-home.module.css'

export function HelpHome() {
  const { t } = useTranslation()

  return (
    <div className={styles.home} data-content-width="narrow">
      <header className={styles.intro}>
        <h1 className={styles.title}>{t('help.link')}</h1>
        <p className={styles.text}>{t('help.intro')}</p>
      </header>
      <section aria-labelledby="help-start-here" className={styles.group}>
        <h2 id="help-start-here" className={styles.heading}>
          {t('help.startHere')}
        </h2>
        <ul className={styles.cards}>
          {HELP_START_CARDS.map(({ questionKey, section }) => (
            <li key={questionKey}>
              <Link
                to={ROUTES.HELP_SECTION}
                params={{ section }}
                className={styles.card}
              >
                {t(questionKey)}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="help-all-sections" className={styles.group}>
        <h2 id="help-all-sections" className={styles.heading}>
          {t('help.allSections')}
        </h2>
        <ul className={styles.cards}>
          {HELP_SECTIONS.map(({ id, icon: Icon, titleKey, descriptionKey }) => (
            <li key={id}>
              <Link
                to={ROUTES.HELP_SECTION}
                params={{ section: id }}
                className={styles.card}
              >
                <Icon
                  className={styles.icon}
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
                <span className={styles.cardTitle}>{t(titleKey)}</span>
                <span className={styles.cardText}>{t(descriptionKey)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <p>
        <PrivacyLink />
      </p>
    </div>
  )
}
