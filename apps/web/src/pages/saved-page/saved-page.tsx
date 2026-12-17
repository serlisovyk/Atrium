import { useTranslation } from 'react-i18next'
import { SavedScreen } from '@features/saved'
import styles from './saved-page.module.css'

export function SavedPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page} data-content-width="narrow">
      <h1 className={styles.title}>{t('saved.title')}</h1>
      <SavedScreen />
    </div>
  )
}
