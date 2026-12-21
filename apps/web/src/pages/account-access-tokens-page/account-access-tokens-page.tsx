import { useTranslation } from 'react-i18next'
import { AccessTokensScreen, ConnectionGuide } from '@features/access-tokens'
import styles from './account-access-tokens-page.module.css'

export function AccountAccessTokensPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page} data-content-width="narrow">
      <h1 className={styles.title}>{t('shell.nav.accessTokens')}</h1>
      <p className={styles.intro}>{t('accessTokens.intro')}</p>
      <AccessTokensScreen />
      <ConnectionGuide />
    </div>
  )
}
