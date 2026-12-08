import { useTranslation } from 'react-i18next'
import { ShortcutsList } from '@features/shortcuts'
import styles from './account-shortcuts-page.module.css'

export function AccountShortcutsPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page} data-content-width="narrow">
      <h1 className={styles.title}>{t('shell.nav.shortcuts')}</h1>
      <ShortcutsList />
    </div>
  )
}
