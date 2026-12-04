import { useTranslation } from 'react-i18next'
import { EmptyState } from '@atrium/ui'
import styles from './overview-page.module.css'

export function OverviewPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('overview.title')}</h1>
      <EmptyState title={t('overview.empty')} />
    </div>
  )
}
