import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import styles from './not-found-page.module.css'

export function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('notFound.title')}</h1>
      <Link to="/" className={styles.link}>
        {t('notFound.home')}
      </Link>
    </div>
  )
}
