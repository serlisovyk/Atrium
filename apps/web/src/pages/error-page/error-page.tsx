import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { ButtonLink } from '@shared/components/button-link'
import { ROUTES } from '@shared/config'
import type { ErrorPageProps } from '../types'
import styles from './error-page.module.css'

export function ErrorPage({ onRetry }: ErrorPageProps) {
  const { t } = useTranslation()

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('errorPage.title')}</h1>
      <p className={styles.text}>{t('errorPage.text')}</p>
      <div className={styles.actions}>
        <Button variant="primary" onClick={onRetry}>
          {t('errorPage.retry')}
        </Button>
        <ButtonLink to={ROUTES.HOME} variant="secondary">
          {t('errorPage.home')}
        </ButtonLink>
      </div>
    </div>
  )
}
